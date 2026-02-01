"""Pydantic models for upload-related requests and responses."""

from pydantic import BaseModel, Field


class PageMetadata(BaseModel):
    """Metadata for a PDF document."""

    title: str | None = Field(default=None, description="PDF title metadata")
    author: str | None = Field(default=None, description="PDF author metadata")
    subject: str | None = Field(default=None, description="PDF subject metadata")
    creator: str | None = Field(default=None, description="PDF creator application")
    producer: str | None = Field(default=None, description="PDF producer application")
    creation_date: str | None = Field(default=None, description="PDF creation date")
    modification_date: str | None = Field(default=None, description="PDF modification date")


class UploadResponse(BaseModel):
    """Response model for successful file upload."""

    session_id: str = Field(..., description="Unique session identifier (UUID)")
    filename: str = Field(..., description="Original filename")
    page_count: int = Field(..., ge=1, description="Number of pages in the PDF")
    file_size_mb: float = Field(..., ge=0, description="File size in megabytes")
    metadata: PageMetadata = Field(..., description="PDF metadata")


class ErrorResponse(BaseModel):
    """Response model for error responses."""

    error: str = Field(..., description="Error type identifier")
    message: str = Field(..., description="Human-readable error message")
    details: dict | None = Field(default=None, description="Additional error details")
