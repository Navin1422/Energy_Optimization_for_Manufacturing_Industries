"""
FastAPI application entry point.
"""
from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.api.routes import energy_tariff, maintenance, telemetry, safety, voice

from backend.core.config import settings
from backend.core.logging_config import logger
from backend.db.database import create_tables
from backend.db.neo4j_client import check_neo4j_health, initialize_schema
from backend.db.redis_client import check_redis_health
from backend.models.schemas import HealthResponse


# ─────────────────────────────────────────────────────────────────────────────
# LangSmith setup (offline-safe — no-op if API key is empty)
# ─────────────────────────────────────────────────────────────────────────────
if settings.langsmith_tracing and settings.langsmith_api_key:
    os.environ["LANGCHAIN_TRACING_V2"] = "true"
    os.environ["LANGCHAIN_ENDPOINT"] = settings.langsmith_endpoint
    os.environ["LANGCHAIN_API_KEY"] = settings.langsmith_api_key
    os.environ["LANGCHAIN_PROJECT"] = settings.langsmith_project


# ─────────────────────────────────────────────────────────────────────────────
# Lifespan
# ─────────────────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting %s v%s", settings.app_name, settings.app_version)

    # Initialize databases
    try:
        await create_tables()
    except Exception as e:
        logger.warning("PostgreSQL init error (continuing): %s", e)

    try:
        await initialize_schema()
    except Exception as e:
        logger.warning("Neo4j schema init error (continuing): %s", e)

    logger.info("All services initialized. Ready to serve.")
    yield

    logger.info("Shutting down...")
    from backend.db.neo4j_client import close_neo4j
    await close_neo4j()


# ─────────────────────────────────────────────────────────────────────────────
# Application
# ─────────────────────────────────────────────────────────────────────────────

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Industrial IoT Multi-Agent Platform — SCADA + Predictive Maintenance",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ────────────────────────────────────────────────────────────────────────────
app.include_router(telemetry.router)
app.include_router(maintenance.router)
app.include_router(energy_tariff.router)
app.include_router(safety.router)
app.include_router(voice.router)



# ─────────────────────────────────────────────────────────────────────────────
# Health Check
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check():
    redis_ok = await check_redis_health()
    neo4j_ok = await check_neo4j_health()

    services = {
        "redis": "healthy" if redis_ok else "degraded",
        "neo4j": "healthy" if neo4j_ok else "degraded",
        "mlx_llm": f"configured at {settings.mlx_base_url}",
        "openrouter": "configured" if settings.openrouter_api_key else "not configured",
        "api": "healthy",
    }

    return HealthResponse(
        status="healthy" if all([redis_ok, neo4j_ok]) else "degraded",
        version=settings.app_version,
        services=services,
    )


@app.get("/", tags=["System"])
async def root():
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "agents": [
            "Node 1: SCADA & Telemetry Interpretation Agent (Qwen3 4B / MLX)",
            "Node 2: Predictive Maintenance Agent (Qwen3 4B / MLX)",
            "Node 3: Machine Safety Guard Agent (Gemini 2.5 Flash / OpenRouter)",
        ],
        "docs": "/docs",
        "safety_ws": "ws://localhost:8000/safety/ws",
    }
