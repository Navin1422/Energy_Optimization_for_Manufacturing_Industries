"""
AI Voice Agent API routes powered by Gemini 2.5 Flash (via OpenRouter) & ElevenLabs TTS.
"""
from __future__ import annotations

import json
from typing import Any, Optional
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException

from backend.core.config import settings
from backend.core.logging_config import logger
from backend.core.openrouter_client import call_openrouter, get_openrouter_client
from backend.core.llm_client import extract_json_from_text
from backend.services.elevenlabs_service import text_to_speech_base64

router = APIRouter(prefix="/voice", tags=["Voice Agent"])


class VoiceChatRequest(BaseModel):
    query: str = Field(..., description="User voice or text query")
    plant_context: Optional[dict[str, Any]] = Field(
        default=None,
        description="Current client-side plant context (load, battery, anomalies, etc.)",
    )


class VoiceAction(BaseModel):
    type: str = Field(
        default="NONE",
        description="Action type: INJECT_SPIKE | SIMULATE_ANOMALY | SET_BATTERY_MODE | TRIGGER_PIPELINE | APPROVE_HITL | REJECT_HITL | NAVIGATE | NONE",
    )
    payload: dict[str, Any] = Field(default_factory=dict)


class VoiceChatResponse(BaseModel):
    text_response: str
    audio_base64: Optional[str] = None
    action: VoiceAction = Field(default_factory=VoiceAction)


VOICE_AGENT_SYSTEM_PROMPT = """You are VoltGuard Voice Agent — the intelligent interactive AI Assistant for an Industrial IoT Swarm platform.

Your goals:
1. Answer the user's question clearly, professionally, and accurately using current plant telemetry and system context.
2. If the user commands an action on the website, trigger the corresponding site command.

AVAILABLE ACTIONS:
- "INJECT_SPIKE": Inject a power surge/spike. Payload: {"amount": 300}
- "SIMULATE_ANOMALY": Trigger machine failure/vibration anomaly. Payload: {"machine_id": "1", "type": "vibration"}
- "SET_BATTERY_MODE": Change BESS battery mode. Payload: {"mode": "FORCE_DISCHARGE" | "FORCE_CHARGE" | "AUTO"}
- "TRIGGER_PIPELINE": Run full AI swarm pipeline & Safety Guard evaluation. Payload: {}
- "NAVIGATE": Switch dashboard page. Payload: {"path": "/" | "/energy" | "/machines" | "/ai-swarm" | "/safety" | "/analytics"}
- "APPROVE_HITL": Approve pending HITL safety request. Payload: {"request_id": "string"}
- "REJECT_HITL": Reject pending HITL safety request. Payload: {"request_id": "string"}
- "RESET": Reset factory simulation. Payload: {}
- "NONE": No action required, standard Q&A.

IMPORTANT FOR VOICE:
The "speech_text" field MUST be spoken-friendly, concise (1-3 sentences), natural, and clear for ElevenLabs text-to-speech reading. Avoid markdown formatting like asterisks or code blocks in "speech_text".

OUTPUT FORMAT:
Return JSON strictly in this format:
```json
{
  "speech_text": "Spoken text response for ElevenLabs TTS...",
  "action": {
    "type": "INJECT_SPIKE | SIMULATE_ANOMALY | SET_BATTERY_MODE | TRIGGER_PIPELINE | NAVIGATE | APPROVE_HITL | REJECT_HITL | RESET | NONE",
    "payload": {}
  }
}
```
"""


@router.post("/chat", response_model=VoiceChatResponse)
async def voice_chat(request: VoiceChatRequest) -> VoiceChatResponse:
    """
    Process user voice/text query with Gemini 2.5 Flash, synthesize audio with ElevenLabs,
    and return structured action for website execution.
    """
    user_query = request.query.strip()
    if not user_query:
        raise HTTPException(status_code=400, detail="Query string cannot be empty.")

    logger.info("Voice Agent | Query received: '%s'", user_query)

    # Build context string
    ctx_str = "No plant context provided."
    if request.plant_context:
        ctx_str = json.dumps(request.plant_context, indent=2)

    prompt = f"USER QUERY:\n{user_query}\n\nCURRENT PLANT CONTEXT:\n{ctx_str}"

    # Call Gemini 2.5 Flash via OpenRouter
    speech_text = "I have processed your request."
    action = VoiceAction(type="NONE", payload={})

    try:
        client = get_openrouter_client()
        raw_llm_out = await call_openrouter(
            client=client,
            system_prompt=VOICE_AGENT_SYSTEM_PROMPT,
            user_message=prompt,
        )

        raw_json = extract_json_from_text(raw_llm_out)
        parsed = json.loads(raw_json) if isinstance(raw_json, str) else raw_json

        if isinstance(parsed, dict):
            speech_text = parsed.get("speech_text", speech_text)
            action_data = parsed.get("action", {})
            if isinstance(action_data, dict):
                action = VoiceAction(
                    type=action_data.get("type", "NONE"),
                    payload=action_data.get("payload", {}),
                )
    except Exception as exc:
        logger.error("Voice Agent | LLM processing error: %s", exc)
        speech_text = f"I encountered an issue processing your query: {user_query}"

    # Clean speech text for TTS
    speech_text_clean = speech_text.replace("*", "").replace("`", "").strip()

    # Generate ElevenLabs Audio
    audio_b64 = await text_to_speech_base64(speech_text_clean)

    return VoiceChatResponse(
        text_response=speech_text_clean,
        audio_base64=audio_b64,
        action=action,
    )
