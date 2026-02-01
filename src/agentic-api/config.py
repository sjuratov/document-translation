"""Application configuration using Pydantic Settings.

Loads environment variables from .env file and validates required values.
"""

from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Mistral Document AI (OCR)
    mistral_document_ai_endpoint: str = Field(
        ...,
        description="Mistral Document AI endpoint URL",
    )
    mistral_document_ai_key: str = Field(
        ...,
        description="Mistral Document AI API key",
    )

    # Azure OpenAI (Translation)
    azure_openai_endpoint: str = Field(
        ...,
        description="Azure OpenAI endpoint URL",
    )
    azure_openai_deployment_name: str = Field(
        default="gpt-4o",
        description="Azure OpenAI deployment name",
    )
    azure_openai_api_version: str = Field(
        default="2024-02-15-preview",
        description="Azure OpenAI API version",
    )

    # Application Settings
    upload_dir: Path = Field(
        default=Path("/tmp/uploads"),
        description="Directory for temporary file uploads",
    )
    max_file_size_mb: int = Field(
        default=100,
        ge=1,
        le=500,
        description="Maximum file size in megabytes",
    )
    file_retention_hours: int = Field(
        default=1,
        ge=1,
        le=24,
        description="Hours to retain uploaded files before cleanup",
    )

    # API Timeouts (seconds)
    mistral_api_timeout: int = Field(
        default=120,
        description="Timeout for Mistral API calls in seconds",
    )
    openai_api_timeout: int = Field(
        default=60,
        description="Timeout for OpenAI API calls in seconds",
    )

    @field_validator("upload_dir", mode="before")
    @classmethod
    def validate_upload_dir(cls, v: str | Path) -> Path:
        """Convert string to Path and ensure directory exists."""
        path = Path(v)
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def max_file_size_bytes(self) -> int:
        """Maximum file size in bytes."""
        return self.max_file_size_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    """Get cached application settings."""
    return Settings()
