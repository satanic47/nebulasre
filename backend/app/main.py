"""NebulaSRE FastAPI application entrypoint."""

import json
from fastapi import Depends, FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from app.config import Settings, get_settings
from app.data.sample_incidents import SAMPLE_INCIDENTS
from app.models import (
    ExecuteActionRequest,
    IncidentRequest,
    ProviderStatus,
    RemediationAction,
    WarRoomReport,
)
from app.services.composio_actions import ComposioActionService
from app.services.orchestrator import stream_war_room_pipeline

app = FastAPI(
    title="NebulaSRE — Autonomous SRE & Incident War-Room Agent",
    version="1.0.0",
    description=(
        "Multi-agent incident triage, live CVE research, NVIDIA Nemotron RCA, "
        "and Composio remediation powered by Nebius Token Factory & Nebius AI Cloud."
    ),
)

_settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=_settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next) -> Response:
    """Attach standard security headers to all HTTP responses."""
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/health")
async def health_check() -> dict:
    return {"status": "ok", "service": "nebulasre-backend"}


@app.get("/api/config/status", response_model=ProviderStatus)
async def config_status(settings: Settings = Depends(get_settings)) -> ProviderStatus:
    return ProviderStatus(
        nebius_token_factory="configured" if settings.nebius_api_key.strip() else "demo_fallback",
        nebius_ai_cloud_gpu="connected" if settings.nebius_cloud_embedder_url.strip() else "local_fallback",
        tavily="configured" if settings.tavily_api_key.strip() else "demo_fallback",
        composio="configured" if settings.composio_api_key.strip() else "simulation_ready",
        default_triage_model=settings.nebius_triage_model,
        default_reasoning_model=settings.nebius_reasoning_model,
    )


@app.get("/api/incidents/samples")
async def list_sample_incidents() -> dict:
    return {"samples": SAMPLE_INCIDENTS}


@app.post("/api/incidents/analyze/stream")
async def analyze_incident_stream(
    req: IncidentRequest,
    settings: Settings = Depends(get_settings),
) -> StreamingResponse:
    return StreamingResponse(
        stream_war_room_pipeline(req, settings),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/incidents/analyze", response_model=WarRoomReport)
async def analyze_incident_sync(
    req: IncidentRequest,
    settings: Settings = Depends(get_settings),
) -> WarRoomReport:
    final_payload = None
    async for chunk in stream_war_room_pipeline(req, settings):
        if chunk.startswith("event: final_report\n"):
            data_line = chunk.split("data: ", 1)[1].strip()
            final_payload = json.loads(data_line)
    if final_payload is None:
        raise RuntimeError("Pipeline completed without emitting final_report")
    return WarRoomReport(**final_payload)


@app.post("/api/actions/execute", response_model=RemediationAction)
async def execute_action(
    req: ExecuteActionRequest,
    settings: Settings = Depends(get_settings),
) -> RemediationAction:
    service = ComposioActionService(
        api_key=settings.composio_api_key,
        default_user_id=settings.composio_user_id,
    )
    return await service.execute_action(req)
