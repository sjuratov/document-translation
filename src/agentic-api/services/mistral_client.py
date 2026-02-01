"""Mistral Document AI client for OCR processing.

Uses Mistral Document AI (mistral-document-ai-2505) deployed on Azure AI Foundry
for extracting text from PDF and image documents.
"""

import base64
import logging
from pathlib import Path
from typing import Any

import requests
from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential,
)

from config import get_settings

logger = logging.getLogger(__name__)

# Supported image formats
SUPPORTED_IMAGE_FORMATS = {"jpeg", "jpg", "png", "gif", "bmp", "tiff", "webp"}


class MistralOCRError(Exception):
    """Custom exception for Mistral OCR errors."""

    def __init__(self, message: str, status_code: int | None = None, retryable: bool = False):
        super().__init__(message)
        self.status_code = status_code
        self.retryable = retryable


def _get_content_type(file_path: str | Path) -> tuple[str, str, str]:
    """Determine content type and document type from file extension.
    
    Returns:
        Tuple of (content_type, doc_type, key)
    """
    file_path = Path(file_path)
    ext = file_path.suffix.lower().lstrip(".")
    
    if ext == "pdf":
        return "application/pdf", "document_url", "document_url"
    elif ext in SUPPORTED_IMAGE_FORMATS:
        content_type = f"image/{ext}" if ext != "jpg" else "image/jpeg"
        return content_type, "image_url", "image_url"
    else:
        raise MistralOCRError(
            f"Unsupported file format: {ext}. Supported: pdf, {', '.join(SUPPORTED_IMAGE_FORMATS)}",
            retryable=False,
        )


def _encode_file_base64(file_path: str | Path) -> str:
    """Read and base64 encode a file."""
    file_path = Path(file_path)
    
    if not file_path.exists():
        raise MistralOCRError(f"File not found: {file_path}", retryable=False)
    
    with open(file_path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=2, min=2, max=10),
    retry=retry_if_exception_type((requests.exceptions.Timeout, requests.exceptions.ConnectionError)),
    before_sleep=lambda retry_state: logger.warning(
        f"Retrying Mistral API call (attempt {retry_state.attempt_number})"
    ),
)
def ocr_document(
    file_path: str | Path,
    include_image_base64: bool = False,
    document_annotation_format: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Extract text from PDF or image using Mistral Document AI.
    
    Args:
        file_path: Path to PDF or image file
        include_image_base64: Include base64 images in response
        document_annotation_format: Optional structured output schema (JSON schema)
        
    Returns:
        OCR response dict with extracted text and metadata
        
    Raises:
        MistralOCRError: If OCR fails
    """
    settings = get_settings()
    
    # Encode file and determine content type
    file_content = _encode_file_base64(file_path)
    content_type, doc_type, key = _get_content_type(file_path)
    
    # Build request payload
    payload: dict[str, Any] = {
        "model": "mistral-document-ai-2505",
        "document": {
            "type": doc_type,
            key: f"data:{content_type};base64,{file_content}",
        },
        "include_image_base64": include_image_base64,
    }
    
    # Add optional structured output
    if document_annotation_format:
        payload["document_annotation_format"] = document_annotation_format
    
    # Make API request
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {settings.mistral_document_ai_key}",
    }
    
    try:
        logger.info(f"Calling Mistral Document AI for: {file_path}")
        response = requests.post(
            settings.mistral_document_ai_endpoint,
            headers=headers,
            json=payload,
            timeout=settings.mistral_api_timeout,
        )
        response.raise_for_status()
        return response.json()
        
    except requests.exceptions.HTTPError as e:
        status_code = e.response.status_code if e.response is not None else None
        
        if status_code == 401:
            raise MistralOCRError("Invalid API key", status_code=401, retryable=False)
        elif status_code == 429:
            raise MistralOCRError("Rate limit exceeded", status_code=429, retryable=True)
        elif status_code == 400:
            error_detail = e.response.text if e.response else "Unknown error"
            raise MistralOCRError(f"Bad request: {error_detail}", status_code=400, retryable=False)
        else:
            error_detail = e.response.text if e.response else str(e)
            raise MistralOCRError(f"OCR failed: {error_detail}", status_code=status_code, retryable=True)
            
    except requests.exceptions.Timeout:
        raise MistralOCRError("OCR request timed out", retryable=True)
    except requests.exceptions.ConnectionError as e:
        raise MistralOCRError(f"Connection error: {e}", retryable=True)


def extract_text(file_path: str | Path) -> str:
    """Extract text from a document (convenience function).
    
    Args:
        file_path: Path to PDF or image file
        
    Returns:
        Extracted text content
        
    Raises:
        MistralOCRError: If OCR fails
    """
    result = ocr_document(file_path)
    
    logger.debug(f"Mistral OCR response keys: {result.keys()}")
    
    try:
        # Azure AI Foundry OCR endpoint format - pages with markdown content
        if "pages" in result:
            # Extract markdown from all pages
            texts = []
            for page in result.get("pages", []):
                if "markdown" in page:
                    texts.append(page["markdown"])
            return "\n\n".join(texts)
        
        # Chat completion format (fallback)
        if "choices" in result:
            return result["choices"][0]["message"]["content"]
        
        # Log unexpected format for debugging
        logger.error(f"Unexpected Mistral response format: {list(result.keys())}")
        raise MistralOCRError(f"Unexpected response format: {list(result.keys())}", retryable=False)
        
    except (KeyError, IndexError) as e:
        logger.error(f"Failed to extract text from response: {e}, keys: {list(result.keys())}")
        raise MistralOCRError(f"Unexpected response format: {e}", retryable=False)


async def ocr_document_async(
    file_path: str | Path,
    include_image_base64: bool = False,
    document_annotation_format: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Async wrapper for OCR processing.
    
    This is a simple async wrapper that runs the sync function in a thread pool.
    For production, consider using aiohttp for true async HTTP calls.
    
    Args:
        file_path: Path to PDF or image file
        include_image_base64: Include base64 images in response
        document_annotation_format: Optional structured output schema
        
    Returns:
        OCR response dict with extracted text and metadata
    """
    import asyncio
    
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(
        None,
        lambda: ocr_document(file_path, include_image_base64, document_annotation_format),
    )


async def extract_text_async(file_path: str | Path) -> str:
    """Async wrapper for text extraction (convenience function).
    
    Args:
        file_path: Path to PDF or image file
        
    Returns:
        Extracted text content
    """
    import asyncio
    
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, lambda: extract_text(file_path))
