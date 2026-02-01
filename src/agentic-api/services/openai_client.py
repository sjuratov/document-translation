"""Azure OpenAI client for horology document translation.

Uses Azure OpenAI GPT-4o with EntraID OAuth authentication for translating
English horology documents to Serbian (Latin script) with domain-specific
terminology handling.
"""

import logging
from typing import Any

from azure.identity import DefaultAzureCredential, get_bearer_token_provider
from openai import AzureOpenAI
from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential,
)

from config import get_settings

logger = logging.getLogger(__name__)


# Horology translation system prompt with term formatting rules
HOROLOGY_SYSTEM_PROMPT = """You are a specialized translator for horology (watchmaking and timekeeping) documentation from English to Serbo-Croatian (Serbian Latin script).

CRITICAL FORMATTING RULES:
1. The translation must be in the spirit of the Serbian language - natural and idiomatic, not literal word-for-word translations.
2. Output must be formatted in Markdown. DO NOT wrap your output in markdown code fences (```). Just output the markdown directly.
3. For EVERY horology term (watch mechanism parts, tools, devices, materials):
   - Write the Serbian term in **Bold**
   - Immediately after, in parentheses, write the English term in *Italic*
   - Example: "...the **eskapa** (*escapement*) controls the release..."
   - Example: "...using a **mesingani nazubljeni breg** (*brass notched cam*)..."
   - IMPORTANT: Apply this formatting EVERY time the term appears, not just the first occurrence.
4. Preserve all images, tables, headers, lists, and paragraph structure.
5. Maintain technical accuracy for specialized terms:
   - Movement components (escapement, balance wheel, mainspring)
   - Complications (chronograph, perpetual calendar, moon phase)
   - Materials (sapphire crystal, titanium, ceramic)
6. Preserve numerical specifications and units exactly.
7. DO NOT include any index, glossary, or term list at the end of your translation. Just translate the content.

EXAMPLE TRANSLATION:
Original: "The escapement controls the release of energy from the mainspring."
Serbian: "**Eskapa** (*escapement*) kontroliše oslobađanje energije iz **glavne opruge** (*mainspring*)."

COMMON HOROLOGY TERMS (use these translations consistently):
- escapement → eskapa / eskpament
- balance wheel → točak ravnoteže / balans točak
- mainspring → glavna opruga
- hairspring → spirala / dlaka opruga
- jewel bearing → rubinski ležaj
- crown → krunica
- dial → brojčanik
- hands → kazaljke
- case → kućište
- movement → mehanizam
- complication → komplikacija
- chronograph → hronograf
- perpetual calendar → večni kalendar
- moon phase → mesečeve mene
- power reserve → rezerva snage
- automatic winding → automatsko navijanje
- manual winding → ručno navijanje

IMPORTANT: Always use Serbian Latin script (latinica), never Cyrillic."""


class OpenAITranslationError(Exception):
    """Custom exception for OpenAI translation errors."""

    def __init__(self, message: str, retryable: bool = False):
        super().__init__(message)
        self.retryable = retryable


def _strip_markdown_code_fences(text: str) -> str:
    """Strip markdown code fences from LLM output.
    
    Models sometimes wrap their markdown output in ```markdown ... ``` blocks.
    This function removes those fences to get the raw markdown content.
    """
    import re
    
    stripped = text.strip()
    
    # Pattern to match ```markdown or ```md or just ``` at the start
    # and ``` at the end
    pattern = r'^```(?:markdown|md)?\s*\n(.*?)\n```\s*$'
    match = re.match(pattern, stripped, re.DOTALL | re.IGNORECASE)
    
    if match:
        return match.group(1).strip()
    
    return text


_client: AzureOpenAI | None = None


def get_openai_client() -> AzureOpenAI:
    """Get or create the Azure OpenAI client with EntraID authentication.
    
    Uses DefaultAzureCredential for authentication which supports:
    - Managed Identity (in Azure)
    - Azure CLI credentials (local development)
    - Environment variables (AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, AZURE_TENANT_ID)
    
    Returns:
        Configured AzureOpenAI client
    """
    global _client
    
    if _client is not None:
        return _client
    
    settings = get_settings()
    
    # Create token provider using DefaultAzureCredential
    credential = DefaultAzureCredential()
    token_provider = get_bearer_token_provider(
        credential,
        "https://cognitiveservices.azure.com/.default"
    )
    
    _client = AzureOpenAI(
        azure_endpoint=settings.azure_openai_endpoint,
        azure_ad_token_provider=token_provider,
        api_version=settings.azure_openai_api_version,
        timeout=settings.openai_api_timeout,
    )
    
    logger.info(f"Azure OpenAI client initialized for endpoint: {settings.azure_openai_endpoint}")
    return _client


@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=1, max=10),
    retry=retry_if_exception_type((TimeoutError, ConnectionError)),
    before_sleep=lambda retry_state: logger.warning(
        f"Retrying OpenAI API call (attempt {retry_state.attempt_number})"
    ),
)
def translate_text(
    text: str,
    temperature: float = 0.3,
    max_tokens: int | None = None,
) -> str:
    """Translate English text to Serbian using Azure OpenAI GPT-4o.
    
    Args:
        text: English text to translate
        temperature: Sampling temperature (0.0-1.0, lower = more deterministic)
        max_tokens: Maximum tokens in response (None = model default)
        
    Returns:
        Translated Serbian text in Markdown format
        
    Raises:
        OpenAITranslationError: If translation fails
    """
    settings = get_settings()
    client = get_openai_client()
    
    try:
        logger.info(f"Translating text ({len(text)} chars)")
        
        messages: list[dict[str, Any]] = [
            {"role": "system", "content": HOROLOGY_SYSTEM_PROMPT},
            {"role": "user", "content": f"Translate the following English horology text to Serbian:\n\n{text}"},
        ]
        
        kwargs: dict[str, Any] = {
            "model": settings.azure_openai_deployment_name,
            "messages": messages,
            "temperature": temperature,
        }
        
        if max_tokens:
            kwargs["max_tokens"] = max_tokens
        
        response = client.chat.completions.create(**kwargs)
        
        if not response.choices:
            raise OpenAITranslationError("Empty response from OpenAI", retryable=True)
        
        translated_text = response.choices[0].message.content
        
        if not translated_text:
            raise OpenAITranslationError("Empty translation content", retryable=True)
        
        # Strip markdown code fences if the model wrapped the output
        # Models sometimes output ```markdown ... ``` around the content
        translated_text = _strip_markdown_code_fences(translated_text)
        
        # Log token usage for monitoring
        if response.usage:
            logger.info(
                f"Translation complete. Tokens: prompt={response.usage.prompt_tokens}, "
                f"completion={response.usage.completion_tokens}, total={response.usage.total_tokens}"
            )
        
        return translated_text
        
    except Exception as e:
        # Handle specific OpenAI errors
        error_str = str(e)
        
        if "429" in error_str or "rate_limit" in error_str.lower():
            raise OpenAITranslationError("Rate limit exceeded", retryable=True)
        elif "401" in error_str or "authentication" in error_str.lower():
            raise OpenAITranslationError("Authentication failed", retryable=False)
        elif "content_filter" in error_str.lower():
            raise OpenAITranslationError("Content filter triggered", retryable=False)
        elif isinstance(e, OpenAITranslationError):
            raise
        else:
            raise OpenAITranslationError(f"Translation failed: {error_str}", retryable=True)


async def translate_text_async(
    text: str,
    temperature: float = 0.3,
    max_tokens: int | None = None,
) -> str:
    """Async wrapper for translation.
    
    This is a simple async wrapper that runs the sync function in a thread pool.
    For production, consider using the async OpenAI client.
    
    Args:
        text: English text to translate
        temperature: Sampling temperature (0.0-1.0)
        max_tokens: Maximum tokens in response
        
    Returns:
        Translated Serbian text in Markdown format
    """
    import asyncio
    
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(
        None,
        lambda: translate_text(text, temperature, max_tokens),
    )


def translate_with_context(
    text: str,
    context: str | None = None,
    temperature: float = 0.3,
    max_tokens: int | None = None,
) -> str:
    """Translate text with additional context for better accuracy.
    
    Args:
        text: English text to translate
        context: Additional context (e.g., document title, previous pages)
        temperature: Sampling temperature
        max_tokens: Maximum tokens in response
        
    Returns:
        Translated Serbian text in Markdown format
    """
    settings = get_settings()
    client = get_openai_client()
    
    try:
        messages: list[dict[str, Any]] = [
            {"role": "system", "content": HOROLOGY_SYSTEM_PROMPT},
        ]
        
        if context:
            messages.append({
                "role": "user",
                "content": f"Context from the document:\n{context}"
            })
            messages.append({
                "role": "assistant", 
                "content": "I understand the context. I'll use it to ensure consistent terminology in the translation."
            })
        
        messages.append({
            "role": "user",
            "content": f"Translate the following English horology text to Serbian:\n\n{text}"
        })
        
        kwargs: dict[str, Any] = {
            "model": settings.azure_openai_deployment_name,
            "messages": messages,
            "temperature": temperature,
        }
        
        if max_tokens:
            kwargs["max_tokens"] = max_tokens
        
        response = client.chat.completions.create(**kwargs)
        
        if not response.choices or not response.choices[0].message.content:
            raise OpenAITranslationError("Empty response from OpenAI", retryable=True)
        
        return response.choices[0].message.content
        
    except OpenAITranslationError:
        raise
    except Exception as e:
        raise OpenAITranslationError(f"Translation failed: {e}", retryable=True)
