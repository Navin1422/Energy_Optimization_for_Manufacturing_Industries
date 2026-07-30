# Industrial IoT Multi-Agent Platform

A production-quality, enterprise-grade, **100% offline** Industrial AI platform combining two orchestrated LangGraph agents for SCADA telemetry interpretation and predictive maintenance health reasoning.

---

## Architecture Overview

```
                          ┌──────────────────────────────────────────┐
                          │    Offline Local MLX Inference Engine     │
                          │   (mlx-community/Qwen3-4B-4bit @ :8080)  │
                          └────────────────────┬─────────────────────┘
                                               │ OpenAI-compatible REST API
                                               ▼
┌─────────────────────────┐      ┌───────────────────────────┐      ┌───────────────────────────┐
│   Raw Telemetry Input   │ ───► │  SCADA Interpretation     │ ───► │  Predictive Maintenance   │
│  (MQTT/PLC/OPC-UA/CSV)  │      │     Agent (Node 1)        │      │      Agent (Node 2)       │
└─────────────────────────┘      └─────────────┬─────────────┘      └─────────────┬─────────────┘
                                               │                                  │
                                               ▼                                  ▼
                                  ┌───────────────────────────┐      ┌───────────────────────────┐
                                  │   Short-Term Memory       │      │  Long-Term & Graph Memory │
                                  │   (In-Memory / Redis)     │      │   (SQLite / PostgreSQL)   │
                                  └───────────────────────────┘      └───────────────────────────┘
```

---

## Key Features

1. **Multi-Agent LangGraph Swarm**
   - **Node 1: SCADA & Telemetry Interpretation Agent** — Validates incoming telemetry, detects anomalies and power demand spikes, computes rolling statistics, and generates operational summaries.
   - **Node 2: Predictive Maintenance Agent** — Queries historical maintenance and knowledge graph patterns, computes composite Health Scores and Remaining Useful Life (RUL), predicts failure modes, and formulates maintenance recommendations.

2. **100% Offline Execution — No Docker Required**
   - Runs directly on your Mac using python3 and local SQLite/In-Memory storage.
   - Powered by local `mlx-community/Qwen3-4B-4bit` served via MLX server.
   - **Zero internet dependencies**.

3. **Deterministic Physics Engine**
   - Health Scores (0–100 composite scale), ISO 10816 Vibration severity classification (Zones A–D), RUL estimation (linear degradation model), and anomaly detection are performed purely in deterministic Python.
   - LLMs only receive pre-processed, structured summaries — never raw numerical streams.

---

## Quickstart Guide (NO DOCKER NEEDED)

### Step 1: Ensure MLX Server is Running
Your local MLX server runs on port 8080:
```bash
mlx_lm.server --model mlx-community/Qwen3-4B-4bit --port 8080
```

### Step 2: Run Python Backend
Open a terminal tab:
```bash
cd /Users/navins/Documents/Agentverse/agentverse/industrial-iot-platform

# Activate environment and install dependencies
python3 -m venv venv
source venv/bin/activate
pip install -r backend/requirements.txt

# Start FastAPI backend
PYTHONPATH=. uvicorn backend.api.main:app --reload --port 8000
```
- **API Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **System Health Check**: [http://localhost:8000/health](http://localhost:8000/health)

### Step 3: Run React Frontend
Open another terminal tab:
```bash
cd /Users/navins/Documents/Agentverse/agentverse/industrial-iot-platform/frontend
npm run dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser!

---

## Standalone Fallback Design

If PostgreSQL, Redis, or Neo4j are not running, the platform automatically activates transparent in-memory fallbacks:
- **Database**: SQLite (`iot_platform.db` created in workspace).
- **Cache**: Fast in-memory Python dictionary store.
- **Knowledge Graph**: In-memory graph pattern mapper.

This allows the entire system to run natively without installing or launching Docker.
