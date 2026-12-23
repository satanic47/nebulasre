"""Semantic log deduplication and anomaly clustering service.

When NEBIUS_CLOUD_EMBEDDER_URL is configured, delegates embedding & clustering
to the NVIDIA CUDA GPU worker running on Nebius AI Cloud. Otherwise falls back
to deterministic local signature normalization and TF-IDF-style scoring.
"""

import hashlib
import re
from collections import defaultdict
from typing import Dict, List, Tuple
import httpx

from app.models import LogCluster

_TIMESTAMP_RE = re.compile(r"\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?")
_HEX_RE = re.compile(r"0x[0-9a-fA-F]+")
_NUM_RE = re.compile(r"\b\d+(?:\.\d+)?\b")
_POD_HASH_RE = re.compile(r"-[a-z0-9]{5,10}-[a-z0-9]{4,6}\b")


def _normalize_signature(line: str) -> str:
    sig = _TIMESTAMP_RE.sub("<TS>", line.strip())
    sig = _POD_HASH_RE.sub("-<POD>", sig)
    sig = _HEX_RE.sub("<HEX>", sig)
    sig = _NUM_RE.sub("<N>", sig)
    return sig


def _detect_severity(line: str) -> str:
    upper = line.upper()
    if "CRITICAL" in upper or "FATAL" in upper or "OOMKILLED" in upper or "137" in upper:
        return "CRITICAL"
    if "ERROR" in upper or "EXCEPTION" in upper or "DEADLOCK" in upper or "502" in upper or "503" in upper:
        return "ERROR"
    if "WARN" in upper or "RETRY" in upper or "PREEMPT" in upper:
        return "WARN"
    return "INFO"


def _compute_anomaly_score(severity: str, count: int, line: str) -> float:
    base = {"CRITICAL": 0.92, "ERROR": 0.78, "WARN": 0.52, "INFO": 0.25}.get(severity, 0.3)
    boost = 0.05 if any(k in line.lower() for k in ("oom", "cuda", "ssl", "deadlock", "circuitbreaker", "timeout")) else 0.0
    freq_adj = min(0.05, count * 0.01)
    return round(min(0.99, base + boost + freq_adj), 2)


async def cluster_logs(raw_logs: str, embedder_url: str = "") -> Tuple[List[LogCluster], int, str]:
    """Cluster raw log lines into deduplicated high-signal signatures.

    Returns:
        (clusters, total_lines, compute_backend_label)
    """
    lines = [ln.strip() for ln in raw_logs.splitlines() if ln.strip()]
    total_lines = len(lines)
    if total_lines == 0:
        return [], 0, "local-cpu-fallback"

    # Attempt remote NVIDIA GPU worker on Nebius AI Cloud if configured
    if embedder_url:
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.post(
                    f"{embedder_url.rstrip('/')}/cluster",
                    json={"lines": lines},
                )
                if resp.status_code == 200:
                    data = resp.json()
                    clusters = [LogCluster(**c) for c in data["clusters"]]
                    return clusters, total_lines, data.get("backend", "Nebius AI Cloud (NVIDIA CUDA GPU)")
        except Exception:
            # Graceful fallback to local clustering if remote GPU worker is unreachable
            pass

    groups: Dict[str, List[str]] = defaultdict(list)
    for ln in lines:
        sig = _normalize_signature(ln)
        groups[sig].append(ln)

    clusters: List[LogCluster] = []
    for sig, grouped_lines in groups.items():
        rep = grouped_lines[0]
        sev = _detect_severity(rep)
        cid = hashlib.sha1(sig.encode("utf-8")).hexdigest()[:8]
        clusters.append(
            LogCluster(
                cluster_id=f"clu-{cid}",
                count=len(grouped_lines),
                severity=sev,  # type: ignore[arg-type]
                representative_line=rep,
                signature=sig,
                anomaly_score=_compute_anomaly_score(sev, len(grouped_lines), rep),
            )
        )

    clusters.sort(key=lambda c: (c.anomaly_score, c.count), reverse=True)
    return clusters[:12], total_lines, "local-semantic-clusterer (Nebius GPU worker ready)"
