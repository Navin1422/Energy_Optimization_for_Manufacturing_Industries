"""
Shared offline LLM client.
Both agents use this single client that points to the local MLX server.
Internet connectivity is NEVER required.
"""
from __future__ import annotations

import json
import re
from typing import Any
from openai import AsyncOpenAI

from backend.core.config import settings
from backend.core.logging_config import logger


def get_llm_client() -> AsyncOpenAI:
    """
    Returns an AsyncOpenAI client configured to call the local MLX server.
    The base_url points to localhost — no external calls are ever made.
    """
    logger.debug("Creating LLM client pointing to %s", settings.mlx_base_url)
    return AsyncOpenAI(
        base_url=settings.mlx_base_url,
        api_key=settings.mlx_api_key,   # MLX server ignores this but the SDK requires it
        timeout=settings.llm_timeout,
    )


async def call_llm(
    client: AsyncOpenAI,
    system_prompt: str,
    user_message: str,
    temperature: float | None = None,
    max_tokens: int | None = None,
) -> str:
    """
    Unified LLM call wrapper with error handling and logging.
    All calls are made to the local MLX server.
    """
    t = temperature if temperature is not None else settings.llm_temperature
    mt = max_tokens if max_tokens is not None else settings.llm_max_tokens

    logger.debug(
        "LLM call | model=%s | temp=%.2f | max_tokens=%d | prompt_len=%d",
        settings.mlx_model_name,
        t,
        mt,
        len(user_message),
    )

    response = await client.chat.completions.create(
        model=settings.mlx_model_name,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ],
        temperature=t,
        max_tokens=mt,
    )

    content = response.choices[0].message.content or ""
    logger.debug(
        "LLM response | tokens=%s | len=%d",
        response.usage.total_tokens if response.usage else "?",
        len(content),
    )
    return content


def extract_json_from_text(text: str) -> dict[str, Any]:
    """
    Extracts and parses JSON object from LLM output.
    Handles markdown code blocks, Qwen <think>...</think> tags, and freeform text.
    """
    # 1. Strip <think>...</think> tags (Qwen3 reasoning format)
    if "</think>" in text:
        text = text.split("</think>")[-1].strip()

    # 2. Strip markdown blocks
    if "```json" in text:
        text = text.split("```json")[1].split("```")[0].strip()
    elif "```" in text:
        text = text.split("```")[1].split("```")[0].strip()

    # 3. Locate outer JSON brackets
    first_brace = text.find("{")
    last_brace = text.rfind("}")
    if first_brace != -1 and last_brace != -1 and last_brace > first_brace:
        json_str = text[first_brace : last_brace + 1]
        try:
            return json.loads(json_str)
        except json.JSONDecodeError:
            # Fallback: fix unescaped newlines inside strings
            cleaned = re.sub(r'(?<!\\)\n', ' ', json_str)
            return json.loads(cleaned)

    raise ValueError(f"Could not locate JSON brackets in text: {text[:100]}...")
