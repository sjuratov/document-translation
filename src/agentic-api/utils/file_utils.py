"""Utility functions for file handling and PDF processing."""

import logging
import shutil
import time
from pathlib import Path

import fitz  # PyMuPDF

from config import get_settings

logger = logging.getLogger(__name__)

# PDF magic bytes
PDF_MAGIC_BYTES = b"%PDF-"


def validate_pdf(file_bytes: bytes) -> bool:
    """Validate that file_bytes represent a valid PDF.

    Args:
        file_bytes: Raw file bytes to validate.

    Returns:
        True if the file is a valid PDF, False otherwise.
    """
    # Check magic bytes
    if not file_bytes.startswith(PDF_MAGIC_BYTES):
        return False

    # Try to open with PyMuPDF to validate structure
    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        # Basic validation - must have at least one page
        is_valid = doc.page_count > 0
        doc.close()
        return is_valid
    except Exception as e:
        logger.warning(f"PDF validation failed: {e}")
        return False


def get_pdf_metadata(file_path: Path) -> dict:
    """Extract metadata from a PDF file.

    Args:
        file_path: Path to the PDF file.

    Returns:
        Dictionary containing PDF metadata including page_count.

    Raises:
        FileNotFoundError: If the file doesn't exist.
        ValueError: If the file is not a valid PDF.
    """
    if not file_path.exists():
        raise FileNotFoundError(f"PDF file not found: {file_path}")

    try:
        doc = fitz.open(file_path)
    except Exception as e:
        raise ValueError(f"Failed to open PDF: {e}") from e

    try:
        metadata = doc.metadata or {}

        result = {
            "page_count": doc.page_count,
            "title": metadata.get("title") or None,
            "author": metadata.get("author") or None,
            "subject": metadata.get("subject") or None,
            "creator": metadata.get("creator") or None,
            "producer": metadata.get("producer") or None,
            "creation_date": metadata.get("creationDate") or None,
            "modification_date": metadata.get("modDate") or None,
        }

        return result
    finally:
        doc.close()


def get_session_dir(session_id: str) -> Path:
    """Get the directory path for a session.

    Args:
        session_id: The session UUID.

    Returns:
        Path to the session directory.
    """
    settings = get_settings()
    return settings.upload_dir / session_id


def cleanup_old_sessions() -> int:
    """Delete session directories older than FILE_RETENTION_HOURS.

    Returns:
        Number of sessions deleted.
    """
    settings = get_settings()
    upload_dir = settings.upload_dir
    retention_seconds = settings.file_retention_hours * 3600
    current_time = time.time()
    deleted_count = 0

    if not upload_dir.exists():
        return 0

    for session_dir in upload_dir.iterdir():
        if not session_dir.is_dir():
            continue

        try:
            # Check directory modification time
            dir_mtime = session_dir.stat().st_mtime
            age_seconds = current_time - dir_mtime

            if age_seconds > retention_seconds:
                shutil.rmtree(session_dir)
                deleted_count += 1
                logger.info(f"Cleaned up old session: {session_dir.name}")
        except Exception as e:
            logger.warning(f"Failed to cleanup session {session_dir.name}: {e}")

    return deleted_count
