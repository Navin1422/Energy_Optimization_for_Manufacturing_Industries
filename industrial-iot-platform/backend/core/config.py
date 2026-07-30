"""
Core configuration for the Industrial IoT Multi-Agent Platform.
All settings are loaded from environment variables with safe defaults.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field
from typing import Optional


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── Application ──────────────────────────────────────────────────────
    app_name: str = "Industrial IoT Multi-Agent Platform"
    app_version: str = "1.0.0"
    debug: bool = Field(default=False, alias="DEBUG")
    environment: str = Field(default="production", alias="ENVIRONMENT")

    # ── MLX / Local LLM ──────────────────────────────────────────────────
    # The MLX server must be running locally before starting the backend.
    mlx_base_url: str = Field(
        default="http://localhost:8080/v1",
        alias="MLX_BASE_URL",
    )
    mlx_model_name: str = Field(
        default="mlx-community/Qwen3-4B-4bit",
        alias="MLX_MODEL_NAME",
    )
    mlx_api_key: str = Field(default="mlx-local", alias="MLX_API_KEY")
    llm_temperature: float = Field(default=0.1, alias="LLM_TEMPERATURE")
    llm_max_tokens: int = Field(default=2048, alias="LLM_MAX_TOKENS")
    llm_timeout: int = Field(default=120, alias="LLM_TIMEOUT")

    # ── OpenRouter / Gemini 2.5 Flash (Safety Guard & Voice Agent) ──────
    openrouter_api_key: str = Field(default="", alias="OPENROUTER_API_KEY")
    openrouter_base_url: str = Field(
        default="https://openrouter.ai/api/v1",
        alias="OPENROUTER_BASE_URL",
    )
    openrouter_model: str = Field(
        default="google/gemini-2.5-flash",
        alias="OPENROUTER_MODEL",
    )
    facility_load_bess_openrouter_api_key: str = Field(
        default="", alias="FACILITY_LOAD_BESS_OPENROUTER_API_KEY"
    )
    cfo_openrouter_api_key: str = Field(
        default="", alias="CFO_OPENROUTER_API_KEY"
    )


    # ── ElevenLabs TTS ───────────────────────────────────────────────────
    elevenlabs_api_key: str = Field(default="", alias="ELEVENLABS_API_KEY")
    elevenlabs_voice_id: str = Field(
        default="JBFqnCBsd6RMkjVDRZzb",
        alias="ELEVENLABS_VOICE_ID",
    )
    elevenlabs_model_id: str = Field(
        default="eleven_multilingual_v2",
        alias="ELEVENLABS_MODEL_ID",
    )


    # ── PostgreSQL ────────────────────────────────────────────────────────
    postgres_host: str = Field(default="localhost", alias="POSTGRES_HOST")
    postgres_port: int = Field(default=5432, alias="POSTGRES_PORT")
    postgres_db: str = Field(default="iot_platform", alias="POSTGRES_DB")
    postgres_user: str = Field(default="iot_user", alias="POSTGRES_USER")
    postgres_password: str = Field(default="iot_password", alias="POSTGRES_PASSWORD")

    @property
    def postgres_dsn(self) -> str:
        return (
            f"postgresql+asyncpg://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    @property
    def postgres_dsn_sync(self) -> str:
        return (
            f"postgresql://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    # ── Redis ─────────────────────────────────────────────────────────────
    redis_host: str = Field(default="localhost", alias="REDIS_HOST")
    redis_port: int = Field(default=6379, alias="REDIS_PORT")
    redis_password: Optional[str] = Field(default=None, alias="REDIS_PASSWORD")
    redis_db: int = Field(default=0, alias="REDIS_DB")

    @property
    def redis_url(self) -> str:
        if self.redis_password:
            return f"redis://:{self.redis_password}@{self.redis_host}:{self.redis_port}/{self.redis_db}"
        return f"redis://{self.redis_host}:{self.redis_port}/{self.redis_db}"

    # ── Neo4j ─────────────────────────────────────────────────────────────
    neo4j_uri: str = Field(default="bolt://localhost:7687", alias="NEO4J_URI")
    neo4j_user: str = Field(default="neo4j", alias="NEO4J_USER")
    neo4j_password: str = Field(default="neo4j_password", alias="NEO4J_PASSWORD")

    # ── LangSmith ─────────────────────────────────────────────────────────
    langsmith_tracing: bool = Field(default=True, alias="LANGCHAIN_TRACING_V2")
    langsmith_endpoint: str = Field(
        default="https://api.smith.langchain.com",
        alias="LANGCHAIN_ENDPOINT",
    )
    langsmith_api_key: str = Field(default="", alias="LANGCHAIN_API_KEY")
    langsmith_project: str = Field(
        default="industrial-iot-platform",
        alias="LANGCHAIN_PROJECT",
    )

    # ── Memory TTLs (seconds) ─────────────────────────────────────────────
    short_term_ttl: int = Field(default=600, alias="SHORT_TERM_TTL")   # 10 min
    session_ttl: int = Field(default=3600, alias="SESSION_TTL")         # 1 hour
    summary_ttl: int = Field(default=86400, alias="SUMMARY_TTL")        # 24 hours

    # ── Thresholds ────────────────────────────────────────────────────────
    vibration_warning_threshold: float = Field(default=4.5, alias="VIBRATION_WARNING")
    vibration_critical_threshold: float = Field(default=7.0, alias="VIBRATION_CRITICAL")
    temperature_warning_threshold: float = Field(default=80.0, alias="TEMP_WARNING")
    temperature_critical_threshold: float = Field(default=95.0, alias="TEMP_CRITICAL")
    pressure_warning_threshold: float = Field(default=8.5, alias="PRESSURE_WARNING")
    pressure_critical_threshold: float = Field(default=10.0, alias="PRESSURE_CRITICAL")
    health_score_warning: float = Field(default=70.0, alias="HEALTH_SCORE_WARNING")
    health_score_critical: float = Field(default=50.0, alias="HEALTH_SCORE_CRITICAL")

    # ── CORS ──────────────────────────────────────────────────────────────
    cors_origins: list[str] = Field(
        default=["http://localhost:5173", "http://localhost:3000"],
        alias="CORS_ORIGINS",
    )


settings = Settings()
