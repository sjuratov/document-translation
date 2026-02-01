"""Pages router for PDF page rendering and thumbnails."""

import io
import logging
from functools import lru_cache
from pathlib import Path

import fitz  # PyMuPDF
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import Response

from models.upload import ErrorResponse
from utils.file_utils import get_session_dir

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/pages", tags=["pages"])

# DPI settings
THUMBNAIL_DPI = 150
FULL_PAGE_DPI = 300


def _get_pdf_path(session_id: str) -> Path:
    """Get the PDF file path for a session.

    Args:
        session_id: The session UUID.

    Returns:
        Path to the PDF file.

    Raises:
        HTTPException: If session or PDF not found.
    """
    session_dir = get_session_dir(session_id)

    if not session_dir.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "error": "session_not_found",
                "message": f"Session {session_id} not found",
            },
        )

    pdf_path = session_dir / "original.pdf"
    if not pdf_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "error": "pdf_not_found",
                "message": f"PDF not found for session {session_id}",
            },
        )

    return pdf_path


def _render_page(pdf_path: Path, page_num: int, dpi: int) -> bytes:
    """Render a PDF page as PNG.

    Args:
        pdf_path: Path to the PDF file.
        page_num: 1-indexed page number.
        dpi: Resolution in DPI.

    Returns:
        PNG image bytes.

    Raises:
        HTTPException: If page number is invalid.
    """
    try:
        doc = fitz.open(pdf_path)
    except Exception as e:
        logger.error(f"Failed to open PDF: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "error": "pdf_error",
                "message": "Failed to open PDF file",
            },
        ) from e

    try:
        # Validate page number (1-indexed)
        if page_num < 1 or page_num > doc.page_count:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "error": "page_not_found",
                    "message": f"Page {page_num} not found. PDF has {doc.page_count} pages.",
                },
            )

        # Get page (0-indexed internally)
        page = doc[page_num - 1]

        # Calculate zoom factor for desired DPI (default is 72 DPI)
        zoom = dpi / 72.0
        matrix = fitz.Matrix(zoom, zoom)

        # Render page to pixmap
        pixmap = page.get_pixmap(matrix=matrix, alpha=False)

        # Convert to PNG bytes
        png_bytes = pixmap.tobytes("png")

        return png_bytes
    finally:
        doc.close()


@lru_cache(maxsize=1000)
def _cached_thumbnail(session_id: str, page_num: int) -> bytes:
    """Cached thumbnail rendering.

    Args:
        session_id: The session UUID.
        page_num: 1-indexed page number.

    Returns:
        PNG image bytes.
    """
    pdf_path = _get_pdf_path(session_id)
    return _render_page(pdf_path, page_num, THUMBNAIL_DPI)


@router.get(
    "/{session_id}/pdf",
    responses={
        200: {"content": {"application/pdf": {}}, "description": "Original PDF file"},
        404: {"model": ErrorResponse, "description": "Session or PDF not found"},
    },
    summary="Get original PDF",
    description="Serve the original uploaded PDF file.",
)
async def get_pdf(session_id: str) -> Response:
    """Get the original PDF file.

    Args:
        session_id: The session UUID.

    Returns:
        PDF file response.
    """
    pdf_path = _get_pdf_path(session_id)
    pdf_bytes = pdf_path.read_bytes()

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Cache-Control": "public, max-age=3600",
            "Content-Disposition": f"inline; filename=original.pdf",
        },
    )


@router.get(
    "/{session_id}/thumbnail/{page_num}",
    responses={
        200: {"content": {"image/png": {}}, "description": "Page thumbnail"},
        404: {"model": ErrorResponse, "description": "Session or page not found"},
    },
    summary="Get page thumbnail",
    description="Render a PDF page as a thumbnail image (150 DPI).",
)
async def get_thumbnail(session_id: str, page_num: int) -> Response:
    """Get a thumbnail image of a PDF page.

    Args:
        session_id: The session UUID.
        page_num: 1-indexed page number.

    Returns:
        PNG image response.
    """
    try:
        png_bytes = _cached_thumbnail(session_id, page_num)
    except HTTPException:
        # Clear cache for this entry on not found
        _cached_thumbnail.cache_clear()
        raise

    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={
            "Cache-Control": "public, max-age=3600",
            "Content-Disposition": f"inline; filename=page_{page_num}_thumbnail.png",
        },
    )


@router.get(
    "/{session_id}/page/{page_num}",
    responses={
        200: {"content": {"image/png": {}}, "description": "Full resolution page"},
        404: {"model": ErrorResponse, "description": "Session or page not found"},
    },
    summary="Get full resolution page",
    description="Render a PDF page as a full resolution image (300 DPI for OCR quality).",
)
async def get_page(session_id: str, page_num: int) -> Response:
    """Get a full resolution image of a PDF page.

    Args:
        session_id: The session UUID.
        page_num: 1-indexed page number.

    Returns:
        PNG image response.
    """
    pdf_path = _get_pdf_path(session_id)
    png_bytes = _render_page(pdf_path, page_num, FULL_PAGE_DPI)

    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={
            "Cache-Control": "public, max-age=3600",
            "Content-Disposition": f"inline; filename=page_{page_num}.png",
        },
    )
