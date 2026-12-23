export interface LogCluster {
  cluster_id: string;
  count: number;
  severity: "CRITICAL" | "ERROR" | "WARN" | "INFO";
  representative_line: string;
  signature: string;
  anomaly_score: number;
}

export interface TriageResult {
  severity: "SEV-1" | "SEV-2" | "SEV-3" | "SEV-4";
  category: string;
  suspected_components: string[];
  search_queries: string[];
  clusters: LogCluster[];
  total_lines_processed: number;
  deduplication_ratio: number;
  compute_backend: string;
}

export interface ResearchSource {
  title: string;
  url: string;
  snippet: string;
  score: number;
  source_type: "cve" | "github_issue" | "status_page" | "docs";
}

export interface ResearchResult {
  queries_executed: string[];
  sources: ResearchSource[];
  synthesis: string;
  live_mode: boolean;
}

export interface RemediationAction {
  action_id: string;
  toolkit: "slack" | "github" | "linear" | "notion";
  tool_name: string;
  title: string;
  description: string;
  payload: Record<string, unknown>;
  status: "proposed" | "executed" | "simulated" | "failed";
  execution_result?: string | null;
}

export interface RootCauseAnalysis {
  summary: string;
  root_cause: string;
  blast_radius: string;
  confidence: number;
  immediate_mitigation: string[];
  permanent_fix: string;
  suggested_patch?: string | null;
  citations: string[];
}

export interface ProviderTelemetry {
  nebius_model_triage: string;
  nebius_model_reasoning: string;
  nebius_endpoint: string;
  nebius_live: boolean;
  nvidia_gpu_backend: string;
  tavily_live: boolean;
  composio_live: boolean;
  prompt_tokens: number;
  completion_tokens: number;
  total_latency_ms: number;
}

export interface WarRoomReport {
  incident_id: string;
  title: string;
  environment: string;
  service_name: string;
  triage: TriageResult;
  research: ResearchResult;
  rca: RootCauseAnalysis;
  actions: RemediationAction[];
  telemetry: ProviderTelemetry;
}

export interface SampleIncident {
  id: string;
  title: string;
  environment: string;
  service_name: string;
  raw_logs: string;
}

export interface ProviderStatus {
  nebius_token_factory: "configured" | "demo_fallback";
  nebius_ai_cloud_gpu: "connected" | "local_fallback";
  tavily: "configured" | "demo_fallback";
  composio: "configured" | "simulation_ready";
  default_triage_model: string;
  default_reasoning_model: string;
}

export interface ApiOverrides {
  nebius_api_key?: string;
  tavily_api_key?: string;
  composio_api_key?: string;
  triage_model?: string;
  reasoning_model?: string;
}
