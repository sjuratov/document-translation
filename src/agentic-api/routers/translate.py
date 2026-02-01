"""Translation router with SSE progress streaming.

Handles the OCR → Translation pipeline for selected PDF pages with
real-time progress updates via Server-Sent Events.
"""

import asyncio
import json
import logging
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import AsyncIterator

import fitz  # PyMuPDF
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from config import get_settings
from models.upload import ErrorResponse
from services.mistral_client import MistralOCRError, extract_text
from services.openai_client import OpenAITranslationError, translate_text
from utils.file_utils import get_session_dir

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["translate"])


class TranslateRequest(BaseModel):
    """Request model for translation."""

    session_id: str = Field(..., description="Upload session ID")
    pages: list[int] = Field(..., description="1-indexed page numbers to translate", min_length=1)


class TranslateResponse(BaseModel):
    """Response model for completed translation."""

    result_id: str = Field(..., description="Result ID for download")
    translated_pages: int = Field(..., description="Number of successfully translated pages")
    failed_pages: list[int] = Field(default_factory=list, description="Page numbers that failed")


@dataclass
class TranslationResult:
    """Container for translation results."""

    result_id: str
    translations: dict[int, str] = field(default_factory=dict)
    ocr_texts: dict[int, str] = field(default_factory=dict)
    failed_pages: list[int] = field(default_factory=list)
    errors: dict[int, str] = field(default_factory=dict)


def _get_pdf_path(session_id: str) -> Path:
    """Get the PDF file path for a session."""
    session_dir = get_session_dir(session_id)

    if not session_dir.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "session_not_found", "message": f"Session {session_id} not found"},
        )

    pdf_path = session_dir / "original.pdf"
    if not pdf_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "pdf_not_found", "message": f"PDF not found for session {session_id}"},
        )

    return pdf_path


def _extract_page_as_temp_image(pdf_path: Path, page_num: int, session_dir: Path) -> Path:
    """Extract a single PDF page as a temporary PNG image.

    Args:
        pdf_path: Path to the PDF file
        page_num: 1-indexed page number
        session_dir: Directory to save temp images

    Returns:
        Path to the generated PNG file
    """
    doc = fitz.open(pdf_path)
    try:
        if page_num < 1 or page_num > doc.page_count:
            raise ValueError(f"Page {page_num} out of range (1-{doc.page_count})")

        page = doc[page_num - 1]  # 0-indexed

        # Render at 300 DPI for OCR quality
        zoom = 300 / 72.0
        matrix = fitz.Matrix(zoom, zoom)
        pixmap = page.get_pixmap(matrix=matrix, alpha=False)

        # Save as PNG
        image_path = session_dir / f"page_{page_num}.png"
        pixmap.save(str(image_path))

        return image_path
    finally:
        doc.close()


def _format_sse_event(event_type: str, data: dict) -> str:
    """Format data as SSE event string."""
    return f"event: {event_type}\ndata: {json.dumps(data)}\n\n"


async def _process_page(
    pdf_path: Path,
    page_num: int,
    session_dir: Path,
    result: TranslationResult,
) -> tuple[bool, str | None]:
    """Process a single page: OCR → Translation.

    Args:
        pdf_path: Path to the PDF
        page_num: 1-indexed page number
        session_dir: Directory for temp files
        result: TranslationResult to store results

    Returns:
        Tuple of (success, error_message)
    """
    # Extract page as image
    try:
        image_path = _extract_page_as_temp_image(pdf_path, page_num, session_dir)
    except Exception as e:
        error_msg = f"Failed to extract page: {e}"
        logger.error(f"Page {page_num}: {error_msg}")
        result.failed_pages.append(page_num)
        result.errors[page_num] = error_msg
        return False, error_msg

    # OCR with Mistral
    try:
        # Run OCR in thread pool since it's synchronous
        ocr_text = await asyncio.get_event_loop().run_in_executor(
            None, lambda: extract_text(image_path)
        )
        result.ocr_texts[page_num] = ocr_text
        logger.info(f"Page {page_num}: OCR complete ({len(ocr_text)} chars)")
    except MistralOCRError as e:
        error_msg = f"OCR failed: {e}"
        logger.error(f"Page {page_num}: {error_msg}")
        result.failed_pages.append(page_num)
        result.errors[page_num] = error_msg
        return False, error_msg
    finally:
        # Cleanup temp image
        try:
            image_path.unlink(missing_ok=True)
        except Exception:
            pass

    # Translation with Azure OpenAI
    try:
        translated_text = await asyncio.get_event_loop().run_in_executor(
            None, lambda: translate_text(ocr_text)
        )
        result.translations[page_num] = translated_text
        logger.info(f"Page {page_num}: Translation complete ({len(translated_text)} chars)")
    except OpenAITranslationError as e:
        error_msg = f"Translation failed: {e}"
        logger.error(f"Page {page_num}: {error_msg}")
        result.failed_pages.append(page_num)
        result.errors[page_num] = error_msg
        return False, error_msg

    return True, None


async def _translation_stream(
    session_id: str,
    pages: list[int],
) -> AsyncIterator[str]:
    """Generate SSE events for translation progress.

    Yields SSE-formatted strings for:
    - progress: Current page and stage updates
    - error: Page-level errors (non-fatal)
    - complete: Final result with download info
    """
    pdf_path = _get_pdf_path(session_id)
    session_dir = get_session_dir(session_id)
    result_id = str(uuid.uuid4())
    result = TranslationResult(result_id=result_id)

    total_pages = len(pages)

    # Send initial event
    yield _format_sse_event("progress", {
        "page": 0,
        "total": total_pages,
        "stage": "starting",
        "status": "processing",
        "message": "Starting translation process...",
    })

    for idx, page_num in enumerate(pages, start=1):
        # OCR stage
        yield _format_sse_event("progress", {
            "page": idx,
            "total": total_pages,
            "page_num": page_num,
            "stage": "ocr",
            "status": "processing",
            "message": f"Extracting text from page {page_num}...",
        })

        # Small delay to allow SSE to flush
        await asyncio.sleep(0.1)

        # Process the page
        success, error_msg = await _process_page(pdf_path, page_num, session_dir, result)

        if not success:
            yield _format_sse_event("error", {
                "page": idx,
                "total": total_pages,
                "page_num": page_num,
                "error": error_msg,
                "retryable": True,
            })
            continue

        # Translation stage (already completed in _process_page)
        yield _format_sse_event("progress", {
            "page": idx,
            "total": total_pages,
            "page_num": page_num,
            "stage": "translation",
            "status": "completed",
            "message": f"Page {page_num} translated successfully",
        })

    # Save results
    result_dir = get_settings().upload_dir / "results" / result_id
    result_dir.mkdir(parents=True, exist_ok=True)

    # Build markdown output
    markdown_content = _build_markdown_output(result, pages)
    output_path = result_dir / "translation.md"
    output_path.write_text(markdown_content, encoding="utf-8")

    # Include content inline if document is small enough (< 100KB)
    # This avoids an extra fetch request from the frontend
    content_size = len(markdown_content.encode('utf-8'))
    include_content = content_size < 100 * 1024  # 100KB limit

    # Final completion event
    complete_event = {
        "result_id": result_id,
        "download_url": f"/api/download/{result_id}",
        "translated_pages": len(result.translations),
        "failed_pages": result.failed_pages,
        "total_pages": total_pages,
    }
    
    if include_content:
        complete_event["content"] = markdown_content

    yield _format_sse_event("complete", complete_event)


def _normalize_page_formatting(translation: str) -> str:
    """Normalize markdown formatting for a translated page.
    
    Ensures consistent formatting across pages by:
    1. Stripping redundant page/book title headers at the start
    2. Downgrading heading levels (h1→h3, h2→h4) to fit under ## Page X structure
    3. Ensuring consistent blank line spacing around headings
    
    Args:
        translation: Raw translated text from LLM
        
    Returns:
        Normalized markdown text
    """
    import re
    
    if not translation or not translation.strip():
        return translation
    
    lines = translation.split('\n')
    result_lines: list[str] = []
    
    # Track if we've seen any real content yet
    seen_content = False
    
    for i, line in enumerate(lines):
        stripped = line.strip()
        
        # Skip empty lines at the very start
        if not seen_content and not stripped:
            continue
        
        # Check if this is a heading
        heading_match = re.match(r'^(#{1,6})\s+(.*)$', stripped)
        
        if heading_match:
            hashes = heading_match.group(1)
            heading_text = heading_match.group(2).strip()
            level = len(hashes)
            
            # Check if this is a redundant page/book title at the start
            # Common patterns: short titles (< 50 chars), common book title words
            if not seen_content and level <= 2:
                # Skip if it's a short generic header (likely page/book title)
                # Common patterns: "Početak", "Početak rada", "Poglavlje X", etc.
                is_redundant = (
                    len(heading_text) < 50 and
                    not re.search(r'!\[.*?\]\(.*?\)', heading_text) and  # Not an image
                    not re.search(r'\*\*.*?\*\*\s*\(\*.*?\*\)', heading_text)  # Not a term definition
                )
                if is_redundant:
                    # Skip this redundant heading
                    continue
            
            # Downgrade heading levels: h1→h3, h2→h4, etc.
            # This ensures all content fits under the ## Page X structure
            new_level = min(level + 2, 6)  # Cap at h6
            new_hashes = '#' * new_level
            
            # Ensure blank line before heading (unless at start of result)
            if result_lines and result_lines[-1].strip():
                result_lines.append('')
            
            result_lines.append(f"{new_hashes} {heading_text}")
            seen_content = True
        else:
            # Regular line (not a heading)
            if stripped:
                seen_content = True
            result_lines.append(line)
    
    # Clean up: remove excessive blank lines (more than 2 consecutive)
    cleaned_lines: list[str] = []
    blank_count = 0
    for line in result_lines:
        if not line.strip():
            blank_count += 1
            if blank_count <= 2:
                cleaned_lines.append(line)
        else:
            blank_count = 0
            cleaned_lines.append(line)
    
    # Remove trailing blank lines
    while cleaned_lines and not cleaned_lines[-1].strip():
        cleaned_lines.pop()
    
    return '\n'.join(cleaned_lines)


def _extract_horology_terms(text: str) -> list[tuple[str, str]]:
    """Extract horology terms from translated text.
    
    Looks for patterns like **Serbian Term** (*English Term*)
    
    Returns:
        List of (serbian_term, english_term) tuples
    """
    import re
    # Match **Bold Serbian** (*Italic English*) pattern
    pattern = r'\*\*([^*]+)\*\*\s*\(\*([^*]+)\*\)'
    matches = re.findall(pattern, text)
    return matches


def _build_horology_index(all_terms: list[tuple[str, str]]) -> str:
    """Build a consolidated horology term index.
    
    Args:
        all_terms: List of (serbian_term, english_term) tuples
        
    Returns:
        Markdown formatted index
    """
    if not all_terms:
        return ""
    
    # Deduplicate and sort
    unique_terms: dict[str, str] = {}
    for serbian, english in all_terms:
        # Normalize: lowercase for dedup key, preserve original case
        key = (serbian.lower(), english.lower())
        if key not in [(s.lower(), e.lower()) for s, e in unique_terms.items()]:
            unique_terms[serbian] = english
    
    # Sort by Serbian term
    sorted_terms = sorted(unique_terms.items(), key=lambda x: x[0].lower())
    
    lines = [
        "## Indeks horoloških termina / Horology Term Index",
        "",
        "| Srpski | English |",
        "|--------|----------|",
    ]
    
    for serbian, english in sorted_terms:
        lines.append(f"| {serbian} | {english} |")
    
    lines.append("")
    return "\n".join(lines)


def _build_markdown_output(result: TranslationResult, pages: list[int]) -> str:
    """Build the final markdown output from translation results."""
    lines = [
        "# Translated Document",
        "",
        f"*Translated {len(result.translations)} of {len(pages)} pages*",
        "",
        "---",
        "",
    ]
    
    # Collect all horology terms across pages
    all_terms: list[tuple[str, str]] = []

    for page_num in pages:
        if page_num in result.translations:
            # Normalize the translation formatting before processing
            translation = _normalize_page_formatting(result.translations[page_num])
            
            # Add page header with proper spacing
            lines.append(f"## Page {page_num}")
            lines.append("")
            
            # Add normalized translation content
            if translation:
                lines.append(translation)
            lines.append("")
            lines.append("---")
            lines.append("")
            # Extract terms from this page
            all_terms.extend(_extract_horology_terms(translation))
        elif page_num in result.errors:
            lines.append(f"## Page {page_num}")
            lines.append("")
            lines.append(f"*Translation failed: {result.errors[page_num]}*")
            lines.append("")
            lines.append("---")
            lines.append("")
    
    # Append consolidated horology term index at the end
    index = _build_horology_index(all_terms)
    if index:
        lines.append(index)

    return "\n".join(lines)


@router.post(
    "/translate",
    responses={
        200: {"description": "SSE stream of translation progress"},
        404: {"model": ErrorResponse, "description": "Session not found"},
        400: {"model": ErrorResponse, "description": "Invalid request"},
    },
    summary="Translate selected PDF pages",
    description="Process selected pages through OCR and translation with SSE progress updates.",
)
async def translate_document(request: TranslateRequest) -> StreamingResponse:
    """Translate selected PDF pages with real-time progress.

    Returns a Server-Sent Events stream with progress updates for each page.
    """
    # Validate session exists
    _get_pdf_path(request.session_id)

    # Validate page numbers
    session_dir = get_session_dir(request.session_id)
    pdf_path = session_dir / "original.pdf"
    doc = fitz.open(pdf_path)
    page_count = doc.page_count
    doc.close()

    invalid_pages = [p for p in request.pages if p < 1 or p > page_count]
    if invalid_pages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "error": "invalid_pages",
                "message": f"Invalid page numbers: {invalid_pages}. Document has {page_count} pages.",
            },
        )

    logger.info(f"Starting translation for session {request.session_id}, pages: {request.pages}")

    return StreamingResponse(
        _translation_stream(request.session_id, request.pages),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # Disable nginx buffering
        },
    )


@router.get(
    "/download/{result_id}",
    responses={
        200: {"content": {"text/markdown": {}}, "description": "Translated document"},
        404: {"model": ErrorResponse, "description": "Result not found"},
    },
    summary="Download translated document",
    description="Download the translated document as a Markdown file.",
)
async def download_result(result_id: str):
    """Download the translated document."""
    result_dir = get_settings().upload_dir / "results" / result_id
    output_path = result_dir / "translation.md"

    if not output_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "result_not_found", "message": f"Result {result_id} not found or expired"},
        )

    content = output_path.read_text(encoding="utf-8")

    return StreamingResponse(
        iter([content]),
        media_type="text/markdown; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="translation_{result_id[:8]}.md"',
        },
    )
