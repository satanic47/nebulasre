"""Pydantic schemas for NebulaSRE incident analysis, telemetry, and actions."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class ApiOverrides(BaseModel):
    """Optional per-request BYOK overrides from the UI settings drawer."""

    nebius_api_key: Optional[str] = None
    tavily_api_key: Optional[str] = None
    composio_api_key: Optional[str] = None
    triage_model: Optional[str] = None
    reasoning_model: Optional[str] = None


class IncidentRequest(BaseModel):
    """Input payload for starting an incident war-room analysis."""

    title: str = Field(..., min_length=3, max_length=200)
    environment: str = Field(default="production", min_length=1, max_length=60)
    service_name: str = Field(default="api-gateway", min_length=1, max_length=100)
    raw_logs: str = Field(..., min_length=10, max_length=50000)
    api_overrides: Optional[ApiOverrides] = None


class LogCluster(BaseModel):
    """A deduplicated, high-signal cluster of log lines."""

    cluster_id: str
    count: int
    severity: Literal["CRITICAL", "ERROR", "WARN", "INFO"]
    representative_line: str
    signature: str
    anomaly_score: float = Field(ge=0.0, le=1.0)


class TriageResult(BaseModel):
    """Stage 1 output: GPU/semantic log clustering + fast Nebius triage."""

    severity: Literal["SEV-1", "SEV-2", "SEV-3", "SEV-4"]
    category: str
    suspected_components: List[str]
    search_queries: List[str]
    clusters: List[LogCluster]
    total_lines_processed: int
    deduplication_ratio: float
    compute_backend: str


class ResearchSource(BaseModel):
    """A verified external finding from Tavily."""

    title: str
    url: str
    snippet: str
    score: float
    source_type: Literal["cve", "github_issue", "status_page", "docs"] = "docs"


class ResearchResult(BaseModel):
    """Stage 2 output: Live Tavily web & CVE intelligence."""

    queries_executed: List[str]
    sources: List[ResearchSource]
    synthesis: str
    live_mode: bool


class RemediationAction(BaseModel):
    """A proposed or executed Composio incident action."""

    action_id: str
    toolkit: Literal["slack", "github", "linear", "notion"]
    tool_name: str
    title: str
    description: str
    payload: Dict[str, Any]
    status: Literal["proposed", "executed", "simulated", "failed"] = "proposed"
    execution_result: Optional[str] = None


class RootCauseAnalysis(BaseModel):
    """Stage 3 output: NVIDIA Nemotron deep RCA + patch plan."""

    summary: str
    root_cause: str
    blast_radius: str
    confidence: float = Field(ge=0.0, le=1.0)
    immediate_mitigation: List[str]
    permanent_fix: str
    suggested_patch: Optional[str] = None
    citations: List[str] = Field(default_factory=list)


class ProviderTelemetry(BaseModel):
    """Live telemetry for Nebius Token Factory, NVIDIA, Tavily, and Composio."""

    nebius_model_triage: str
    nebius_model_reasoning: str
    nebius_endpoint: str
    nebius_live: bool
    nvidia_gpu_backend: str
    tavily_live: bool
    composio_live: bool
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_latency_ms: int = 0


class WarRoomReport(BaseModel):
    """Complete end-to-end War-Room response."""

    incident_id: str
    title: str
    environment: str
    service_name: str
    triage: TriageResult
    research: ResearchResult
    rca: RootCauseAnalysis
    actions: List[RemediationAction]
    telemetry: ProviderTelemetry


class ExecuteActionRequest(BaseModel):
    """Request to execute a proposed Composio action."""

    action: RemediationAction
    composio_api_key: Optional[str] = None
    user_id: Optional[str] = None
    dry_run: bool = False


class ProviderStatus(BaseModel):
    """Health & configuration status for the UI header pills."""

    nebius_token_factory: Literal["configured", "demo_fallback"]
    nebius_ai_cloud_gpu: Literal["connected", "local_fallback"]
    tavily: Literal["configured", "demo_fallback"]
    composio: Literal["configured", "simulation_ready"]
    default_triage_model: str
    default_reasoning_model: str
