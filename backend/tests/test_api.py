"""End-to-end API and service tests for NebulaSRE."""

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_config_status():
    resp = client.get("/api/config/status")
    assert resp.status_code == 200
    data = resp.json()
    assert "nebius_token_factory" in data
    assert "default_reasoning_model" in data


def test_sample_incidents():
    resp = client.get("/api/incidents/samples")
    assert resp.status_code == 200
    samples = resp.json()["samples"]
    assert len(samples) >= 3


def test_analyze_incident_sync_and_execute_action():
    payload = {
        "title": "Inference Pod CrashLoopBackOff: CUDA OOM",
        "environment": "production-us-east",
        "service_name": "nemotron-inference-worker",
        "raw_logs": (
            "2026-12-20T01:42:11.104Z ERROR [torch.cuda] torch.OutOfMemoryError: CUDA out of memory.\n"
            "2026-12-20T01:42:11.490Z CRITICAL [kubelet] Pod nemotron-worker-7d9f8c-x9k2p exited with code 137 (OOMKilled)\n"
        ),
    }
    resp = client.post("/api/incidents/analyze", json=payload)
    assert resp.status_code == 200
    report = resp.json()
    assert report["triage"]["severity"] == "SEV-1"
    assert len(report["triage"]["clusters"]) == 2
    assert len(report["research"]["sources"]) >= 1
    assert report["rca"]["confidence"] > 0.5
    assert len(report["actions"]) == 4

    # Execute first action in dry_run mode
    act_resp = client.post(
        "/api/actions/execute",
        json={"action": report["actions"][0], "dry_run": True},
    )
    assert act_resp.status_code == 200
    assert act_resp.json()["status"] == "simulated"


def test_security_headers_and_input_validation():
    resp = client.get("/api/config/status")
    assert resp.headers.get("X-Content-Type-Options") == "nosniff"
    assert resp.headers.get("X-Frame-Options") == "DENY"
    assert resp.headers.get("Cache-Control") == "no-store"

    # Title too short & raw_logs too short should fail validation cleanly
    bad_resp = client.post(
        "/api/incidents/analyze",
        json={"title": "ab", "raw_logs": "short"},
    )
    assert bad_resp.status_code == 422


def test_sse_stream_endpoint():
    payload = {
        "title": "Postgres Deadlock & Pool Exhaustion",
        "environment": "production",
        "service_name": "billing-worker",
        "raw_logs": (
            "2026-12-20T00:58:40Z ERROR [asyncpg] DeadlockDetectedError: deadlock detected\n"
            "2026-12-20T00:58:41Z CRITICAL [k8s] Readiness probe failed 500\n"
        ),
    }
    with client.stream("POST", "/api/incidents/analyze/stream", json=payload) as resp:
        assert resp.status_code == 200
        body = "".join(resp.iter_text())
    assert "event: stage_start" in body
    assert "event: stage_complete" in body
    assert "event: final_report" in body
