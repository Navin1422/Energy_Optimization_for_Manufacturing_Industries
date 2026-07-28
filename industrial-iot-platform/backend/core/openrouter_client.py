"""
OpenRouter API client for the Safety Guard Agent.
Uses the OpenAI-compatible REST endpoint at https://openrouter.ai/api/v1
with Gemini 2.5 Flash as the backing model.
"""
from __future__ import annotations

from openai import AsyncOpenAI

from backend.core.config import settings
from backend.core.logging_config import logger


def get_openrouter_client() -> AsyncOpenAI:
    """
    Returns an AsyncOpenAI client configured to call OpenRouter.
    The `base_url` points to OpenRouter's OpenAI-compatible endpoint.
    """
    if not settings.openrouter_api_key:
        raise RuntimeError(
            "OPENROUTER_API_KEY is not set. "
            "Add it to your .env file to enable the Safety Guard Agent."
        )
    return AsyncOpenAI(
        base_url=settings.openrouter_base_url,
        api_key=settings.openrouter_api_key,
        timeout=60,
        default_headers={
            "HTTP-Referer": "https://industrial-iot-platform.local",
            "X-Title": "Industrial IoT Safety Guard Agent",
        },
    )


async def call_openrouter(
    client: AsyncOpenAI,
    system_prompt: str,
    user_message: str,
    temperature: float = 0.1,
    max_tokens: int = 2048,
) -> str:
    """
    Unified call wrapper for OpenRouter / Gemini 2.5 Flash.
    """
    logger.info(
        "OpenRouter call | model=%s | prompt_len=%d",
        settings.openrouter_model,
        len(user_message),
    )
    response = await client.chat.completions.create(
        model=settings.openrouter_model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ],
        temperature=temperature,
        max_tokens=max_tokens,
    )
    content = response.choices[0].message.content or ""
    logger.info(
        "OpenRouter response | tokens=%s | len=%d",
        response.usage.total_tokens if response.usage else "?",
        len(content),
    )
    return content
