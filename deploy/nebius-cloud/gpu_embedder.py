"""NVIDIA CUDA GPU log-embedding & clustering microservice for Nebius AI Cloud.

Deploy this service on a Nebius AI Cloud GPU VM (NVIDIA H100 / L40S) and point
NEBIUS_CLOUD_EMBEDDER_URL in the main backend to http://<nebius-vm-ip>:8081.
"""

import hashlib
import os
from typing import List
from fastapi import FastAPI
from pydantic import BaseModel

try:
    import torch
    from sentence_transformers import SentenceTransformer, util
    HAS_TORCH = True
except ImportError:
    HAS_TORCH = False

app = FastAPI(title="NebulaSRE Nebius AI Cloud NVIDIA GPU Clusterer")

MODEL_NAME = os.environ.get("EMBEDDING_MODEL", "BAAI/bge-small-en-v1.5")
_DEVICE = "cuda" if (HAS_TORCH and torch.cuda.is_available()) else "cpu"
_MODEL = SentenceTransformer(MODEL_NAME, device=_DEVICE) if HAS_TORCH else None


class ClusterRequest(BaseModel):
    lines: List[str]


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "device": _DEVICE,
        "cuda_available": bool(HAS_TORCH and torch.cuda.is_available()),
        "gpu_name": torch.cuda.get_device_name(0) if (HAS_TORCH and torch.cuda.is_available()) else "none",
    }


@app.post("/cluster")
def cluster_lines(req: ClusterRequest) -> dict:
    lines = [ln.strip() for ln in req.lines if ln.strip()]
    if not lines:
        return {"clusters": [], "backend": f"Nebius AI Cloud ({_DEVICE})"}

    if _MODEL is None:
        return {"clusters": [], "backend": "cpu-unavailable"}

    embeddings = _MODEL.encode(lines, convert_to_tensor=True, normalize_embeddings=True)
    clusters = []
    assigned = [False] * len(lines)

    for i, line in enumerate(lines):
        if assigned[i]:
            continue
        assigned[i] = True
        group_indices = [i]
        sims = util.cos_sim(embeddings[i], embeddings)[0]
        for j in range(i + 1, len(lines)):
            if not assigned[j] and float(sims[j]) >= 0.86:
                assigned[j] = True
                group_indices.append(j)

        upper = line.upper()
        sev = "CRITICAL" if "CRITICAL" in upper or "OOM" in upper else "ERROR" if "ERROR" in upper else "WARN" if "WARN" in upper else "INFO"
        cid = hashlib.sha1(line.encode("utf-8")).hexdigest()[:8]
        clusters.append(
            {
                "cluster_id": f"gpu-{cid}",
                "count": len(group_indices),
                "severity": sev,
                "representative_line": line,
                "signature": line[:120],
                "anomaly_score": 0.94 if sev == "CRITICAL" else 0.81 if sev == "ERROR" else 0.55,
            }
        )

    gpu_label = torch.cuda.get_device_name(0) if torch.cuda.is_available() else "CPU"
    return {
        "clusters": clusters[:12],
        "backend": f"Nebius AI Cloud ({gpu_label})",
    }
