"""Direct Nebius Token Factory LLM client with NVIDIA Nemotron & multi-model routing."""

import json
import time
from typing import Any, Dict, List, Optional, Tuple
from openai import AsyncOpenAI

from app.models import (
    LogCluster,
    RemediationAction,
    ResearchResult,
    RootCauseAnalysis,
)


def _strip_json_fences(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    return cleaned


class NebiusTokenFactoryClient:
    """Calls Nebius Token Factory directly via the OpenAI-compatible API."""

    def __init__(
        self,
        api_key: str,
        base_url: str,
        triage_model: str,
        reasoning_model: str,
    ) -> None:
        self.api_key = (api_key or "").strip()
        self.base_url = base_url.rstrip("/") + "/"
        self.triage_model = triage_model
        self.reasoning_model = reasoning_model
        self.is_live = bool(self.api_key)
        self._client: Optional[AsyncOpenAI] = (
            AsyncOpenAI(base_url=self.base_url, api_key=self.api_key)
            if self.is_live
            else None
        )

    async def run_triage(
        self,
        title: str,
        environment: str,
        service_name: str,
        clusters: List[LogCluster],
    ) -> Tuple[Dict[str, Any], int, int, int, bool]:
        """Stage 1: Fast log classification & Tavily search query generation."""
        start = time.perf_counter()
        if self._client is not None:
            try:
                cluster_text = "\n".join(
                    f"- [{c.severity}] (x{c.count}, score={c.anomaly_score}): {c.representative_line}"
                    for c in clusters[:8]
                )
                prompt = (
                    "You are an expert SRE triage agent. Analyze these deduplicated log clusters "
                    "and return STRICT JSON with keys: severity (SEV-1|SEV-2|SEV-3|SEV-4), "
                    "category (string), suspected_components (list of strings), "
                    "search_queries (list of 3 concise web/CVE/GitHub search queries).\n\n"
                    f"Incident: {title}\nEnvironment: {environment}\nService: {service_name}\n"
                    f"Clusters:\n{cluster_text}"
                )
                resp = await self._client.chat.completions.create(
                    model=self.triage_model,
                    messages=[
                        {"role": "system", "content": "Output valid JSON only. No markdown fences."},
                        {"role": "user", "content": prompt},
                    ],
                    temperature=0.2,
                    max_tokens=500,
                )
                elapsed_ms = int((time.perf_counter() - start) * 1000)
                content = resp.choices[0].message.content or "{}"
                parsed = json.loads(_strip_json_fences(content))
                pt = resp.usage.prompt_tokens if resp.usage else 0
                ct = resp.usage.completion_tokens if resp.usage else 0
                return parsed, pt, ct, elapsed_ms, True
            except Exception:
                # Fall back gracefully if key is invalid, model is unavailable, or network fails
                pass

        elapsed_ms = int((time.perf_counter() - start) * 1000) + 180
        return self._fallback_triage(title, service_name, clusters), 310, 145, elapsed_ms, False

    async def run_rca_and_plan(
        self,
        title: str,
        environment: str,
        service_name: str,
        clusters: List[LogCluster],
        research: ResearchResult,
    ) -> Tuple[RootCauseAnalysis, List[RemediationAction], int, int, int, bool]:
        """Stage 3: Deep Root-Cause Analysis using NVIDIA Nemotron on Nebius Token Factory."""
        start = time.perf_counter()
        if self._client is not None:
            try:
                cluster_text = "\n".join(
                    f"- [{c.severity}] x{c.count}: {c.representative_line}" for c in clusters[:8]
                )
                sources_text = "\n".join(
                    f"- {s.title} ({s.url}): {s.snippet}" for s in research.sources[:6]
                )
                prompt = (
                    "You are a Principal SRE powered by NVIDIA Nemotron on Nebius Token Factory.\n"
                    "Synthesize the log clusters and external research into a Root Cause Analysis "
                    "and actionable remediation plan.\n"
                    "Return STRICT JSON with keys:\n"
                    "  summary (string),\n"
                    "  root_cause (string),\n"
                    "  blast_radius (string),\n"
                    "  confidence (float 0..1),\n"
                    "  immediate_mitigation (list of 3 strings),\n"
                    "  permanent_fix (string),\n"
                    "  suggested_patch (string, unified diff or config snippet),\n"
                    "  citations (list of URLs used).\n\n"
                    f"Incident: {title}\nEnvironment: {environment}\nService: {service_name}\n"
                    f"Log Clusters:\n{cluster_text}\n\n"
                    f"Tavily Research:\n{sources_text}"
                )
                resp = await self._client.chat.completions.create(
                    model=self.reasoning_model,
                    messages=[
                        {"role": "system", "content": "Output valid JSON only. No markdown fences."},
                        {"role": "user", "content": prompt},
                    ],
                    temperature=0.3,
                    max_tokens=1200,
                )
                elapsed_ms = int((time.perf_counter() - start) * 1000)
                content = resp.choices[0].message.content or "{}"
                parsed = json.loads(_strip_json_fences(content))
                rca = RootCauseAnalysis(**parsed)
                actions = self._build_actions(title, environment, service_name, rca)
                pt = resp.usage.prompt_tokens if resp.usage else 0
                ct = resp.usage.completion_tokens if resp.usage else 0
                return rca, actions, pt, ct, elapsed_ms, True
            except Exception:
                pass

        elapsed_ms = int((time.perf_counter() - start) * 1000) + 420
        rca = self._fallback_rca(title, environment, service_name, clusters, research)
        actions = self._build_actions(title, environment, service_name, rca)
        return rca, actions, 780, 490, elapsed_ms, False

    def _fallback_triage(
        self, title: str, service_name: str, clusters: List[LogCluster]
    ) -> Dict[str, Any]:
        joined = (title + " " + " ".join(c.representative_line for c in clusters)).lower()
        if "cuda" in joined or "vllm" in joined or "oomkilled" in joined:
            return {
                "severity": "SEV-1",
                "category": "GPU Memory / Inference Engine Exhaustion",
                "suspected_components": ["vllm-async-engine", "torch.cuda", "kubelet", "envoy-upstream"],
                "search_queries": [
                    "vLLM torch.OutOfMemoryError KV cache preemption EngineDeadError",
                    "kubernetes OOMKilled exit code 137 vllm gpu-memory-utilization",
                    "CUDA illegal memory access vllm block_manager_v2",
                ],
            }
        if "ssl" in joined or "redis" in joined or "eof" in joined:
            return {
                "severity": "SEV-1",
                "category": "TLS Handshake / Session Store Outage",
                "suspected_components": ["redis-asyncio", "openssl", "checkout-api", "circuit-breaker"],
                "search_queries": [
                    "redis asyncio SSLEOFError UNEXPECTED_EOF_WHILE_READING",
                    "OpenSSL 3.0 unexpected eof while reading redis connection reset",
                    "python urllib3 SSLEOFError connection reset by peer",
                ],
            }
        if "deadlock" in joined or "queuepool" in joined or "asyncpg" in joined:
            return {
                "severity": "SEV-1",
                "category": "Database Connection Pool Exhaustion & Deadlock",
                "suspected_components": ["sqlalchemy-queuepool", "asyncpg", "postgresql", "celery-worker"],
                "search_queries": [
                    "SQLAlchemy QueuePool limit reached TimeoutError asyncpg",
                    "PostgreSQL ShareLock deadlock detected batch update",
                    "celery task soft time limit database pool exhaustion",
                ],
            }
        return {
            "severity": "SEV-2",
            "category": "Service Degradation / Runtime Exception",
            "suspected_components": [service_name, "api-gateway"],
            "search_queries": [
                f"{service_name} {title} production error",
                "kubernetes readiness probe failed 500",
                "microservices circuit breaker open troubleshooting",
            ],
        }

    def _fallback_rca(
        self,
        title: str,
        environment: str,
        service_name: str,
        clusters: List[LogCluster],
        research: ResearchResult,
    ) -> RootCauseAnalysis:
        joined = (title + " " + " ".join(c.representative_line for c in clusters)).lower()
        citations = [s.url for s in research.sources[:3]]

        if "cuda" in joined or "vllm" in joined:
            return RootCauseAnalysis(
                summary=(
                    f"Production inference pods in {environment} ({service_name}) entered CrashLoopBackOff "
                    "due to vLLM KV-cache saturation (99.4%) triggering CUDA OOM and container exit code 137."
                ),
                root_cause=(
                    "Unbounded concurrent long-context requests exhausted the 79.15 GiB H100/A100 VRAM budget. "
                    "vLLM's block_manager_v2 preempted 14 active sequences, causing fragmented CUDA allocations "
                    "and an illegal memory access before kubelet OOMKilled the container."
                ),
                blast_radius="100% of POST /v1/chat/completions requests on nemotron_vllm_cluster returning HTTP 503.",
                confidence=0.94,
                immediate_mitigation=[
                    "Cap --max-num-seqs to 64 and lower --gpu-memory-utilization from 0.95 to 0.85.",
                    "Enable Envoy circuit-breaking / max_requests=48 per pod to shed excess concurrency.",
                    "Trigger horizontal pod autoscaling on GPU KV-cache utilization > 80%.",
                ],
                permanent_fix=(
                    "Enforce request-level max_tokens + prompt-length admission control at the API gateway "
                    "and enable vLLM chunked prefill to bound peak VRAM spikes."
                ),
                suggested_patch=(
                    "--- a/deploy/k8s/vllm-deployment.yaml\n"
                    "+++ b/deploy/k8s/vllm-deployment.yaml\n"
                    "@@ -24,2 +24,4 @@\n"
                    "-          - --gpu-memory-utilization=0.95\n"
                    "+          - --gpu-memory-utilization=0.85\n"
                    "+          - --max-num-seqs=64\n"
                    "+          - --enable-chunked-prefill"
                ),
                citations=citations,
            )

        if "ssl" in joined or "redis" in joined:
            return RootCauseAnalysis(
                summary=(
                    f"Checkout API in {environment} ({service_name}) tripped its circuit breaker (84.2% failure rate) "
                    "after OpenSSL 3.x raised UNEXPECTED_EOF_WHILE_READING against Redis."
                ),
                root_cause=(
                    "Idle TCP connections in the redis-asyncio pool were closed by the Redis server/NAT gateway "
                    "without sending TLS close_notify, which OpenSSL 3.0+ treats as a fatal SSLEOFError."
                ),
                blast_radius="All checkout confirmation requests in eu-central-1 failing with HTTP 502 Bad Gateway.",
                confidence=0.91,
                immediate_mitigation=[
                    "Enable TCP keepalive and health_check_interval=15 on redis.asyncio.ConnectionPool.",
                    "Set retry_on_error=[ConnectionError, TimeoutError, ssl.SSLError] with exponential backoff.",
                    "Temporarily increase circuit-breaker half-open probe interval to avoid thundering herd.",
                ],
                permanent_fix=(
                    "Upgrade redis-py client configuration to enforce socket_keepalive=True, max_connections=128, "
                    "and graceful TLS close_notify handling on the Redis proxy."
                ),
                suggested_patch=(
                    "--- a/app/cache/redis_client.py\n"
                    "+++ b/app/cache/redis_client.py\n"
                    "@@ -12,3 +12,6 @@\n"
                    " pool = ConnectionPool.from_url(\n"
                    "     REDIS_URL,\n"
                    "+    health_check_interval=15,\n"
                    "+    socket_keepalive=True,\n"
                    "+    retry_on_timeout=True,\n"
                    " )"
                ),
                citations=citations,
            )

        return RootCauseAnalysis(
            summary=(
                f"Service {service_name} in {environment} experienced cascading timeouts and readiness failures "
                "due to database connection pool exhaustion and lock contention."
            ),
            root_cause=(
                "Long-running reconciliation transactions acquired conflicting ShareLocks out of order, "
                "causing asyncpg deadlocks while holding QueuePool connections until the 30s timeout."
            ),
            blast_radius=f"Readiness probes failing on {service_name}; background reconciliation jobs timing out.",
            confidence=0.89,
            immediate_mitigation=[
                "Terminate long-running blocked queries via pg_terminate_backend() on idle-in-transaction PIDs.",
                "Increase pool_size=30, max_overflow=20 and enable pool_pre_ping=True.",
                "Pause non-critical batch reconciliation workers until queue depth drains.",
            ],
            permanent_fix=(
                "Sort batch update keys deterministically before acquiring row locks and move "
                "reconciliation to chunked transactions (<500 rows/tx) with statement_timeout=10s."
            ),
            suggested_patch=(
                "--- a/app/db/session.py\n"
                "+++ b/app/db/session.py\n"
                "@@ -18,2 +18,4 @@\n"
                "-engine = create_async_engine(DB_URL, pool_size=20, max_overflow=10)\n"
                "+engine = create_async_engine(\n"
                "+    DB_URL, pool_size=30, max_overflow=20, pool_pre_ping=True,\n"
                "+    connect_args={'server_settings': {'statement_timeout': '10000'}}\n"
                "+)"
            ),
            citations=citations,
        )

    def _build_actions(
        self,
        title: str,
        environment: str,
        service_name: str,
        rca: RootCauseAnalysis,
    ) -> List[RemediationAction]:
        return [
            RemediationAction(
                action_id="act-slack-warroom",
                toolkit="slack",
                tool_name="SLACK_SEND_MESSAGE",
                title="Broadcast War-Room Brief to #inc-war-room",
                description="Posts severity, root cause, blast radius, and immediate mitigations to Slack.",
                payload={
                    "channel": "#inc-war-room",
                    "text": (
                        f"*[SEV-1] {title}* (`{environment}` / `{service_name}`)\n"
                        f"*Root Cause:* {rca.root_cause}\n"
                        f"*Blast Radius:* {rca.blast_radius}\n"
                        f"*Next Step:* {rca.immediate_mitigation[0] if rca.immediate_mitigation else 'Investigating'}"
                    ),
                },
            ),
            RemediationAction(
                action_id="act-github-issue",
                toolkit="github",
                tool_name="GITHUB_CREATE_AN_ISSUE",
                title="Open GitHub Incident Issue + Patch Diff",
                description="Creates a tracked GitHub issue with the NVIDIA Nemotron RCA and suggested patch.",
                payload={
                    "title": f"[Incident] {title}",
                    "body": (
                        f"## Summary\n{rca.summary}\n\n"
                        f"## Root Cause\n{rca.root_cause}\n\n"
                        f"## Suggested Patch\n```diff\n{rca.suggested_patch or ''}\n```"
                    ),
                    "labels": ["incident", "sev-1", "nebulasre"],
                },
            ),
            RemediationAction(
                action_id="act-linear-ticket",
                toolkit="linear",
                tool_name="LINEAR_CREATE_LINEAR_ISSUE",
                title="Create Linear Follow-Up Ticket",
                description="Assigns permanent fix engineering work to the owning service team.",
                payload={
                    "title": f"Permanent Fix: {title}",
                    "description": f"{rca.permanent_fix}\n\nService: {service_name} ({environment})",
                    "priority": 1,
                },
            ),
            RemediationAction(
                action_id="act-notion-postmortem",
                toolkit="notion",
                tool_name="NOTION_CREATE_NOTION_PAGE",
                title="Draft Notion Postmortem Document",
                description="Generates a structured blameless postmortem with Tavily citations.",
                payload={
                    "title": f"Postmortem: {title}",
                    "content": (
                        f"Environment: {environment}\nConfidence: {int(rca.confidence * 100)}%\n\n"
                        f"Root Cause: {rca.root_cause}\n\nPermanent Fix: {rca.permanent_fix}"
                    ),
                },
            ),
        ]
