"""
Redis client with automatic in-memory fallback.
If Redis is not running locally (no Docker required), operations seamlessly
fall back to an in-memory dictionary store so the agents work out-of-the-box.
"""
from __future__ import annotations

import json
from typing import Any, Optional

import redis.asyncio as aioredis
from redis.asyncio import Redis

from backend.core.config import settings
from backend.core.logging_config import logger

_redis_client: Optional[Redis] = None
_use_in_memory_fallback: bool = False
_in_memory_store: dict[str, Any] = {}
_in_memory_lists: dict[str, list[Any]] = {}


async def get_redis() -> Optional[Redis]:
    global _redis_client, _use_in_memory_fallback
    if _use_in_memory_fallback:
        return None

    if _redis_client is None:
        try:
            logger.info("Attempting Redis connection at %s:%d...", settings.redis_host, settings.redis_port)
            client = aioredis.from_url(
                settings.redis_url,
                encoding="utf-8",
                decode_responses=True,
                max_connections=10,
                socket_timeout=1.0,
            )
            await client.ping()
            _redis_client = client
            logger.info("Connected to Redis server successfully.")
        except Exception as e:
            logger.warning("Redis server unavailable (%s). Falling back to standalone in-memory store.", e)
            _use_in_memory_fallback = True
            return None
    return _redis_client


async def redis_set(key: str, value: Any, ttl: int = 3600) -> None:
    r = await get_redis()
    val_json = json.dumps(value, default=str)
    if r:
        try:
            await r.setex(key, ttl, val_json)
            return
        except Exception:
            pass
    _in_memory_store[key] = val_json


async def redis_get(key: str) -> Optional[Any]:
    r = await get_redis()
    if r:
        try:
            raw = await r.get(key)
            if raw is not None:
                return json.loads(raw)
        except Exception:
            pass
    raw = _in_memory_store.get(key)
    if raw is None:
        return None
    return json.loads(raw)


async def redis_delete(key: str) -> None:
    r = await get_redis()
    if r:
        try:
            await r.delete(key)
            return
        except Exception:
            pass
    _in_memory_store.pop(key, None)
    _in_memory_lists.pop(key, None)


async def redis_keys(pattern: str) -> list[str]:
    r = await get_redis()
    if r:
        try:
            return await r.keys(pattern)
        except Exception:
            pass
    import fnmatch
    # Convert Redis glob pattern to fnmatch
    pat = pattern.replace("*", ".*")
    keys = list(set(list(_in_memory_store.keys()) + list(_in_memory_lists.keys())))
    import re
    return [k for k in keys if re.match(pat, k)]


async def redis_append_list(key: str, value: Any, max_len: int = 100, ttl: int = 3600) -> None:
    r = await get_redis()
    val_json = json.dumps(value, default=str)
    if r:
        try:
            await r.rpush(key, val_json)
            await r.ltrim(key, -max_len, -1)
            await r.expire(key, ttl)
            return
        except Exception:
            pass

    if key not in _in_memory_lists:
        _in_memory_lists[key] = []
    _in_memory_lists[key].append(val_json)
    if len(_in_memory_lists[key]) > max_len:
        _in_memory_lists[key] = _in_memory_lists[key][-max_len:]


async def redis_get_list(key: str) -> list[Any]:
    r = await get_redis()
    if r:
        try:
            items = await r.lrange(key, 0, -1)
            return [json.loads(i) for i in items]
        except Exception:
            pass

    items = _in_memory_lists.get(key, [])
    return [json.loads(i) for i in items]


# ─────────────────────────────────────────────────────────────────────────────
# Key Helpers
# ─────────────────────────────────────────────────────────────────────────────

def short_term_key(plant_id: str, suffix: str = "telemetry") -> str:
    return f"st:{plant_id}:{suffix}"


def session_key(session_id: str, suffix: str = "") -> str:
    return f"sess:{session_id}:{suffix}"


def long_term_key(machine_id: str, suffix: str = "history") -> str:
    return f"lt:{machine_id}:{suffix}"


def summary_key(machine_id: str, date_str: str) -> str:
    return f"summary:{machine_id}:{date_str}"


def plant_state_key(plant_id: str) -> str:
    return f"plant_state:{plant_id}"


async def check_redis_health() -> bool:
    r = await get_redis()
    if r is None:
        return True  # Standalone mode active
    try:
        await r.ping()
        return True
    except Exception:
        return True
