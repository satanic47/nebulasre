"""Multi-stage SRE War-Room orchestrator with real-time SSE event streaming."""

import json
import time
import uuid
from typing import AsyncGenerator

from app.config import Settings
from app.models import (
    IncidentRequest,
    ProviderTelemetry,
    TriageResult,
    WarRoomReport,
)
from app.services.gpu_cluster import cluster_logs
from app.services.nebius_llm import NebiusTokenFactoryClient
from app.services.tavily_research import TavilyResearchService


def _sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


async def stream_war_room_pipeline(
    req: IncidentRequest,
    settings: Settings,
) -> AsyncGenerator[str, None]:
    """Runs the 4-stage SRE pipeline and yields SSE progress & final report events."""
    t_start = time.perf_counter()
    incident_id = f"inc-{uuid.uuid4().hex[:8]}"

    overrides = req.api_overrides
    nebius_key = (overrides.nebius_api_key if overrides and overrides.nebius_api_key else settings.nebius_api_key)
    tavily_key = (overrides.tavily_api_key if overrides and overrides.tavily_api_key else settings.tavily_api_key)
    composio_key = (overrides.composio_api_key if overrides and overrides.composio_api_key else settings.composio_api_key)
    triage_model = (overrides.triage_model if overrides and overrides.triage_model else settings.nebius_triage_model)
    reasoning_model = (overrides.reasoning_model if overrides and overrides.reasoning_model else settings.nebius_reasoning_model)

    nebius_client = NebiusTokenFactoryClient(
        api_key=nebius_key,
        base_url=settings.nebius_base_url,
        triage_model=triage_model,
        reasoning_model=reasoning_model,
    )
    tavily_service = TavilyResearchService(api_key=tavily_key)

    # ── Stage 1: GPU Semantic Log Clustering + Fast Triage ──────────────────
    yield _sse(
        "stage_start",
        {
            "stage": "triage",
            "label": "GPU Log Clustering & Fast Nebius Triage",
            "model": triage_model,
        },
    )
    clusters, total_lines, compute_backend = await cluster_logs(
        req.raw_logs, settings.nebius_cloud_embedder_url
    )
    triage_json, pt1, ct1, _, nebius_live_1 = await nebius_client.run_triage(
        req.title, req.environment, req.service_name, clusters
    )

    dedup_ratio = round(1.0 - (len(clusters) / max(1, total_lines)), 2)
    triage = TriageResult(
        severity=triage_json.get("severity", "SEV-2"),
        category=triage_json.get("category", "Service Degradation"),
        suspected_components=triage_json.get("suspected_components", [req.service_name]),
        search_queries=triage_json.get("search_queries", [req.title]),
        clusters=clusters,
        total_lines_processed=total_lines,
        deduplication_ratio=max(0.0, dedup_ratio),
        compute_backend=compute_backend,
    )
    yield _sse("stage_complete", {"stage": "triage", "data": triage.model_dump()})

    # ── Stage 2: Tavily Live CVE & Advisory Research ────────────────────────
    yield _sse(
        "stage_start",
        {
            "stage": "research",
            "label": "Tavily Live CVE & Issue Research",
            "queries": triage.search_queries,
        },
    )
    research = await tavily_service.research_incident(triage.search_queries)
    yield _sse("stage_complete", {"stage": "research", "data": research.model_dump()})

    # ── Stage 3: NVIDIA Nemotron Deep RCA + Patch & Action Planning ─────────
    yield _sse(
        "stage_start",
        {
            "stage": "rca",
            "label": "NVIDIA Nemotron Deep Root-Cause Analysis",
            "model": reasoning_model,
        },
    )
    rca, actions, pt2, ct2, _, nebius_live_2 = await nebius_client.run_rca_and_plan(
        req.title, req.environment, req.service_name, clusters, research
    )
    yield _sse(
        "stage_complete",
        {
            "stage": "rca",
            "data": {
                "rca": rca.model_dump(),
                "actions": [a.model_dump() for a in actions],
            },
        },
    )

    # ── Stage 4: Final Report & Telemetry ───────────────────────────────────
    total_ms = int((time.perf_counter() - t_start) * 1000)
    telemetry = ProviderTelemetry(
        nebius_model_triage=triage_model,
        nebius_model_reasoning=reasoning_model,
        nebius_endpoint=settings.nebius_base_url,
        nebius_live=nebius_live_1 or nebius_live_2,
        nvidia_gpu_backend=compute_backend,
        tavily_live=research.live_mode,
        composio_live=bool((composio_key or "").strip()),
        prompt_tokens=pt1 + pt2,
        completion_tokens=ct1 + ct2,
        total_latency_ms=total_ms,
    )

    report = WarRoomReport(
        incident_id=incident_id,
        title=req.title,
        environment=req.environment,
        service_name=req.service_name,
        triage=triage,
        research=research,
        rca=rca,
        actions=actions,
        telemetry=telemetry,
    )
    yield _sse("final_report", report.model_dump())
