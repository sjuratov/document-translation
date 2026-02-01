"""Upload router for PDF file uploads."""

import logging
import uuid
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile, status
from fastapi.responses import JSONResponse

from config import get_settings
from models.upload import ErrorResponse, PageMetadata, UploadResponse
from utils.file_utils import get_pdf_metadata, get_session_dir, validate_pdf

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["upload"])

# PDF MIME type
PDF_MIME_TYPE = "application/pdf"


@router.post(
    "/upload",
    response_model=UploadResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Invalid file type"},
        413: {"model": ErrorResponse, "description": "File too large"},
        422: {"model": ErrorResponse, "description": "Corrupted PDF"},
        500: {"model": ErrorResponse, "description": "Storage error"},
    },
    summary="Upload a PDF file",
    description="Upload a PDF file for translation. Returns session ID and document metadata.",
)
async def upload_pdf(
    file: UploadFile = File(..., description="PDF file to upload"),
) -> UploadResponse:
    """Upload a PDF file for translation.

    Args:
        file: The uploaded PDF file.

    Returns:
        UploadResponse with session_id and document metadata.

    Raises:
        HTTPException: For various validation and storage errors.
    """
    settings = get_settings()

    # Validate MIME type
    if file.content_type != PDF_MIME_TYPE:
        logger.warning(f"Invalid MIME type: {file.content_type}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "error": "invalid_file_type",
                "message": f"Expected {PDF_MIME_TYPE}, got {file.content_type}",
            },
        )

    # Read file content
    try:
        file_bytes = await file.read()
    except Exception as e:
        logger.error(f"Failed to read uploaded file: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "error": "read_error",
                "message": "Failed to read uploaded file",
            },
        ) from e

    # Check file size
    file_size = len(file_bytes)
    if file_size > settings.max_file_size_bytes:
        logger.warning(f"File too large: {file_size} bytes")
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail={
                "error": "file_too_large",
                "message": f"File size {file_size / (1024*1024):.1f}MB exceeds limit of {settings.max_file_size_mb}MB",
            },
        )

    # Check file size > 0
    if file_size == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "error": "empty_file",
                "message": "Uploaded file is empty",
            },
        )

    # Validate PDF (magic bytes and structure)
    if not validate_pdf(file_bytes):
        logger.warning("Invalid PDF structure")
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "error": "corrupted_pdf",
                "message": "File is not a valid PDF or is corrupted",
            },
        )

    # Generate session ID
    session_id = str(uuid.uuid4())
    session_dir = get_session_dir(session_id)

    # Create session directory and save file
    try:
        session_dir.mkdir(parents=True, exist_ok=True)
        pdf_path = session_dir / "original.pdf"
        pdf_path.write_bytes(file_bytes)
        logger.info(f"Saved PDF to {pdf_path}")
    except Exception as e:
        logger.error(f"Failed to save file: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "error": "storage_error",
                "message": "Failed to save uploaded file",
            },
        ) from e

    # Extract PDF metadata
    try:
        metadata_dict = get_pdf_metadata(pdf_path)
    except ValueError as e:
        logger.error(f"Failed to extract PDF metadata: {e}")
        # Clean up the session directory since PDF is invalid
        try:
            import shutil
            shutil.rmtree(session_dir)
        except Exception:
            pass
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "error": "corrupted_pdf",
                "message": "Failed to read PDF metadata - file may be corrupted",
            },
        ) from e

    # Build response
    page_metadata = PageMetadata(
        title=metadata_dict.get("title"),
        author=metadata_dict.get("author"),
        subject=metadata_dict.get("subject"),
        creator=metadata_dict.get("creator"),
        producer=metadata_dict.get("producer"),
        creation_date=metadata_dict.get("creation_date"),
        modification_date=metadata_dict.get("modification_date"),
    )

    response = UploadResponse(
        session_id=session_id,
        filename=file.filename or "original.pdf",
        page_count=metadata_dict["page_count"],
        file_size_mb=round(file_size / (1024 * 1024), 2),
        metadata=page_metadata,
    )

    logger.info(f"Upload successful: session={session_id}, pages={response.page_count}")
    return response
