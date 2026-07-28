"""
Database client: PostgreSQL with transparent SQLite local file fallback.
If PostgreSQL is not running (no Docker required), operations seamlessly
fall back to SQLite (`iot_platform.db`) so the application works out-of-the-box.
"""
from __future__ import annotations

import os
from datetime import datetime
from typing import AsyncGenerator

from sqlalchemy import Column, DateTime, Float, Integer, String, Text, JSON
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from backend.core.config import settings
from backend.core.logging_config import logger


class Base(DeclarativeBase):
    pass


class TelemetryRecord(Base):
    __tablename__ = "telemetry_records"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(String(36), index=True, nullable=False)
    plant_id = Column(String(100), index=True, nullable=False)
    machine_id = Column(String(100), index=True, nullable=False)
    timestamp = Column(DateTime, index=True, nullable=False)
    power_kw = Column(Float, nullable=True)
    temperature_c = Column(Float, nullable=True)
    vibration_mms = Column(Float, nullable=True)
    pressure_bar = Column(Float, nullable=True)
    rpm = Column(Float, nullable=True)
    current_a = Column(Float, nullable=True)
    raw_data = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class HealthAssessmentRecord(Base):
    __tablename__ = "health_assessments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    assessment_id = Column(String(36), unique=True, index=True, nullable=False)
    session_id = Column(String(36), index=True, nullable=False)
    machine_id = Column(String(100), index=True, nullable=False)
    assessed_at = Column(DateTime, index=True, nullable=False)
    health_score = Column(Float, nullable=False)
    risk_level = Column(String(20), nullable=False)
    rul_days = Column(Float, nullable=True)
    maintenance_priority = Column(String(20), nullable=True)
    reasoning = Column(Text, nullable=True)
    full_data = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class PlantStateRecord(Base):
    __tablename__ = "plant_states"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(String(36), unique=True, index=True, nullable=False)
    plant_id = Column(String(100), index=True, nullable=False)
    timestamp = Column(DateTime, index=True, nullable=False)
    total_power_kw = Column(Float, nullable=True)
    demand_spike = Column(Integer, default=0)
    anomaly_count = Column(Integer, default=0)
    operational_summary = Column(Text, nullable=True)
    full_data = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class MaintenanceEventRecord(Base):
    __tablename__ = "maintenance_events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    record_id = Column(String(36), unique=True, index=True, nullable=False)
    machine_id = Column(String(100), index=True, nullable=False)
    maintenance_type = Column(String(100), nullable=False)
    performed_at = Column(DateTime, index=True, nullable=False)
    performed_by = Column(String(200), nullable=True)
    description = Column(Text, nullable=True)
    downtime_hours = Column(Float, default=0.0)
    cost_usd = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class EnergyTariffRecord(Base):
    __tablename__ = "energy_tariff_records"
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, index=True, nullable=False)
    plant_id = Column(String(100), index=True, nullable=False)
    machine_id = Column(String(100), index=True, nullable=True)
    current_bill = Column(Float, nullable=False, default=0.0)
    energy_kwh = Column(Float, nullable=False, default=0.0)
    power_kw = Column(Float, nullable=False, default=0.0)
    demand_kw = Column(Float, nullable=False, default=0.0)
    predicted_bill = Column(Float, nullable=False, default=0.0)
    peak_events = Column(JSON, nullable=True)
    risk_level = Column(String(20), nullable=False, default="LOW")
    recommendations = Column(JSON, nullable=True)
    full_data = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class TariffConfigRecord(Base):
    __tablename__ = "tariff_configs"
    id = Column(Integer, primary_key=True, autoincrement=True)
    plant_id = Column(String(100), unique=True, index=True, nullable=False)
    config = Column(JSON, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


# ─────────────────────────────────────────────────────────────────────────────
# Engine & Session Management with Fallback
# ─────────────────────────────────────────────────────────────────────────────

_engine = None
_sessionmaker = None


def AsyncSessionLocal():
    get_engine()
    return _sessionmaker()



def get_engine():
    global _engine, _sessionmaker
    if _engine is None:
        use_postgres = os.environ.get("USE_POSTGRES", "false").lower() == "true"
        if use_postgres:
            try:
                pg_dsn = settings.postgres_dsn
                logger.info("Attempting PostgreSQL connection at %s:%d...", settings.postgres_host, settings.postgres_port)
                eng = create_async_engine(
                    pg_dsn,
                    echo=False,
                    pool_pre_ping=True,
                )
                _engine = eng
                _sessionmaker = async_sessionmaker(eng, expire_on_commit=False)
            except Exception as e:
                logger.warning("PostgreSQL connection error: %s. Using SQLite fallback.", e)
                _engine = None

        if _engine is None:
            sqlite_db_path = os.path.join(os.getcwd(), "iot_platform.db")
            logger.info("Using standalone SQLite database at: %s", sqlite_db_path)
            sqlite_dsn = f"sqlite+aiosqlite:///{sqlite_db_path}"
            eng = create_async_engine(sqlite_dsn, echo=False)
            _engine = eng
            _sessionmaker = async_sessionmaker(eng, expire_on_commit=False)

    return _engine



async def get_db() -> AsyncGenerator[AsyncSession, None]:
    get_engine()
    async with _sessionmaker() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


async def create_tables() -> None:
    eng = get_engine()
    try:
        async with eng.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables initialized successfully.")
    except Exception as e:
        logger.warning("Database table creation warning: %s. Falling back to SQLite.", e)
        # Force SQLite fallback engine
        sqlite_db_path = os.path.join(os.getcwd(), "iot_platform.db")
        sqlite_dsn = f"sqlite+aiosqlite:///{sqlite_db_path}"
        fallback_eng = create_async_engine(sqlite_dsn, echo=False)
        global _engine, _sessionmaker
        _engine = fallback_eng
        _sessionmaker = async_sessionmaker(fallback_eng, expire_on_commit=False)
        async with fallback_eng.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Fallback SQLite database initialized at %s", sqlite_db_path)
