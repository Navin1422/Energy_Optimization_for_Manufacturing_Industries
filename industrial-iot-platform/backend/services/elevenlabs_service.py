"""
ElevenLabs Text-To-Speech (TTS) Service.
Uses ElevenLabs API to convert AI Voice Agent text responses into high-quality audio bytes / base64 string.
"""
from __future__ import annotations

import base64
import httpx

from backend.core.config import settings
from backend.core.logging_config import logger


async def text_to_speech_base64(
    text: str,
    voice_id: str | None = None,
    model_id: str | None = None,
) -> str | None:
    """
    Synthesize text using ElevenLabs API and return base64-encoded MP3 audio string.
    Returns None if ElevenLabs API key is missing or request fails.
    """
    api_key = settings.elevenlabs_api_key
    if not api_key:
        logger.warning("ElevenLabs | ELEVENLABS_API_KEY is missing. Skipping TTS generation.")
        return None

    target_voice = voice_id or settings.elevenlabs_voice_id
    target_model = model_id or settings.elevenlabs_model_id

    url = f"https://api.elevenlabs.io/v1/text-to-speech/{target_voice}?optimize_streaming_latency=3"
    headers = {
        "xi-api-key": api_key,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg",
    }

    payload = {
        "text": text,
        "model_id": target_model,
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.75,
        },
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code == 200:
                audio_bytes = resp.content
                b64_audio = base64.b64encode(audio_bytes).decode("utf-8")
                logger.info(
                    "ElevenLabs TTS | Successfully synthesized %d chars into %d audio bytes",
                    len(text), len(audio_bytes),
                )
                return b64_audio
            else:
                logger.error(
                    "ElevenLabs TTS failed | HTTP %d: %s",
                    resp.status_code, resp.text[:200],
                )
                return None
    except Exception as exc:
        logger.error("ElevenLabs TTS exception: %s", exc)
        return None
