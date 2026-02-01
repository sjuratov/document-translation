"""Service clients for document translation.

This module exports the Mistral OCR and Azure OpenAI translation clients.
"""

from services.mistral_client import (
    MistralOCRError,
    extract_text,
    extract_text_async,
    ocr_document,
    ocr_document_async,
)
from services.openai_client import (
    HOROLOGY_SYSTEM_PROMPT,
    OpenAITranslationError,
    get_openai_client,
    translate_text,
    translate_text_async,
    translate_with_context,
)

__all__ = [
    # Mistral OCR
    "MistralOCRError",
    "ocr_document",
    "ocr_document_async",
    "extract_text",
    "extract_text_async",
    # Azure OpenAI Translation
    "OpenAITranslationError",
    "get_openai_client",
    "translate_text",
    "translate_text_async",
    "translate_with_context",
    "HOROLOGY_SYSTEM_PROMPT",
]
