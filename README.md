# NebulaSRE — Autonomous SRE & Incident War-Room Agent

[![License: MIT](https://img.shields.io/badge/License-MIT-cyan.svg)](LICENSE)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-nebulasre.vercel.app-06b6d4)](https://nebulasre.vercel.app)

**Live App:** [https://nebulasre.vercel.app](https://nebulasre.vercel.app)

**NebulaSRE** is an autonomous multi-agent Incident War-Room platform built for the **Nebius AI Builder Hackathon**. It turns raw production stack traces and Kubernetes/GPU logs into deduplicated anomaly clusters, live CVE/issue intelligence, a cited **NVIDIA Nemotron** root-cause analysis with a unified patch diff, and one-click **Composio** remediation actions across Slack, GitHub, Linear, and Notion.

---

## Architecture & Sponsor Integrations

```text
Raw Production Logs / Stack Trace
        │
        ▼
[1] Nebius AI Cloud (NVIDIA CUDA GPU Worker) ──► Semantic Log Deduplication & Anomaly Scoring
        │
        ▼
[2] Nebius Token Factory (Fast Triage Model) ──► Severity Classification & Search Query Generation
        │
        ▼
[3] Tavily Advanced Search API ────────────────► Live CVE, GitHub Issue & Status Page Grounding
        │
        ▼
[4] Nebius Token Factory (NVIDIA Nemotron) ────► Deep Root-Cause Analysis + Unified Patch Diff
        │
        ▼
[5] Composio Action Router ────────────────────► Slack War-Room, GitHub Issue, Linear Ticket, Notion Postmortem
```

### How Each Technology Is Used
- **Nebius Token Factory (`https://api.tokenfactory.nebius.com/v1/`)**: Direct OpenAI-compatible API calls with two-stage model routing:
  - Fast Triage (`meta-llama/Llama-3.3-70B-Instruct` or configurable) for log classification and query synthesis.
  - Deep Reasoning (`nvidia/nemotron-3-super` or configurable) for Root-Cause Analysis, blast-radius assessment, and patch generation.
- **NVIDIA**:
  - **NVIDIA Nemotron** reasoning model on Nebius Token Factory.
  - **NVIDIA CUDA GPU Log Clusterer** (`deploy/nebius-cloud/gpu_embedder.py` + `Dockerfile.gpu`) using PyTorch & `sentence-transformers` on NVIDIA GPUs (H100/L40S) to deduplicate high-volume stack traces before LLM reasoning.
- **Nebius AI Cloud**: Hosts the containerized backend and the optional NVIDIA CUDA GPU log-embedding microservice (`deploy/nebius-cloud/`).
- **Tavily**: Parallel `search_depth="advanced"` queries correlating stack traces against live NVD CVEs, GitHub issues, and library documentation.
- **Composio**: Executes real incident workflows (`SLACK_SEND_MESSAGE`, `GITHUB_CREATE_AN_ISSUE`, `LINEAR_CREATE_LINEAR_ISSUE`, `NOTION_CREATE_NOTION_PAGE`) with a safe Dry-Run toggle and BYOK support.

---

## Quick Start (Local Development)

### 1. Configure Environment
```bash
cp .env.example .env
# Add your NEBIUS_API_KEY, TAVILY_API_KEY, and COMPOSIO_API_KEY (optional: works in Instant Demo Mode without keys!)
```

> **Note:** NebulaSRE includes an **Instant Demo Mode** and a **BYOK (Bring Your Own Key)** modal in the UI, so you can test the full 4-stage SSE War-Room pipeline immediately even before your Nebius Builder Program credits are approved.

### 2. Run the FastAPI Backend
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3. Run the Next.js Frontend
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Run with Docker Compose
```bash
docker compose up --build
```

### 5. Deploy the NVIDIA GPU Clusterer on Nebius AI Cloud
```bash
cd deploy/nebius-cloud
chmod +x deploy.sh
./deploy.sh
# Then set NEBIUS_CLOUD_EMBEDDER_URL=http://<NEBIUS_VM_IP>:8081 in .env
```

---

## Running Tests
```bash
cd backend
pytest -v
```

---

## License
MIT License — see [LICENSE](LICENSE).
