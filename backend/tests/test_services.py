"""Unit tests for NebulaSRE backend services."""

import asyncio
from unittest.mock import MagicMock, patch

from app.models import ExecuteActionRequest, LogCluster, RemediationAction
from app.services.composio_actions import ComposioActionService
from app.services.gpu_cluster import _detect_severity, _normalize_signature, cluster_logs
from app.services.nebius_llm import NebiusTokenFactoryClient, _strip_json_fences
from app.services.tavily_research import TavilyResearchService, _classify_source


def test_strip_json_fences():
    raw = "```json\n{\"severity\": \"SEV-1\"}\n```"
    assert _strip_json_fences(raw) == '{"severity": "SEV-1"}'
    assert _strip_json_fences('{"ok": true}') == '{"ok": true}'


def test_log_normalization_and_deduplication():
    logs = "\n".join(
        [
            "2026-12-20T01:42:11.104Z ERROR [torch.cuda] CUDA out of memory on pod-abcde-1234",
            "2026-12-20T01:42:12.209Z ERROR [torch.cuda] CUDA out of memory on pod-fghij-5678",
            "2026-12-20T01:42:13.000Z CRITICAL [kubelet] container exited with code 137",
        ]
    )
    clusters, total_lines, backend = asyncio.run(cluster_logs(logs))
    assert total_lines == 3
    assert len(clusters) == 2
    assert clusters[0].severity == "CRITICAL"
    assert "local-semantic-clusterer" in backend


def test_empty_logs_cluster():
    clusters, total_lines, _ = asyncio.run(cluster_logs("   \n  \n"))
    assert clusters == []
    assert total_lines == 0


def test_normalize_signature_and_severity():
    sig = _normalize_signature("2026-12-20T01:00:00Z ERROR addr=0xdeadbeef count=42")
    assert "<TS>" in sig
    assert "<HEX>" in sig
    assert "<N>" in sig
    assert _detect_severity("FATAL OOMKilled") == "CRITICAL"
    assert _detect_severity("WARN retrying request") == "WARN"
    assert _detect_severity("INFO started") == "INFO"


def test_nebius_fallback_triage_and_rca_branches():
    client = NebiusTokenFactoryClient(
        api_key="",
        base_url="https://api.tokenfactory.nebius.com/v1/",
        triage_model="meta-llama/Llama-3.3-70B-Instruct",
        reasoning_model="nvidia/nemotron-3-super",
    )
    assert client.is_live is False

    redis_cluster = [
        LogCluster(
            cluster_id="clu-1",
            count=2,
            severity="ERROR",
            representative_line="ssl.SSLError: UNEXPECTED_EOF_WHILE_READING on redis",
            signature="ssl.SSLError",
            anomaly_score=0.85,
        )
    ]
    triage, pt, ct, _, live = asyncio.run(
        client.run_triage("Redis TLS outage", "prod", "checkout", redis_cluster)
    )
    assert live is False
    assert triage["severity"] == "SEV-1"
    assert pt > 0 and ct > 0

    tavily = TavilyResearchService(api_key="")
    research = asyncio.run(tavily.research_incident(triage["search_queries"]))
    assert research.live_mode is False
    assert len(research.sources) >= 2

    rca, actions, _, _, _, rca_live = asyncio.run(
        client.run_rca_and_plan("Redis TLS outage", "prod", "checkout", redis_cluster, research)
    )
    assert rca_live is False
    assert rca.confidence > 0.8
    assert len(actions) == 4
    assert {a.toolkit for a in actions} == {"slack", "github", "linear", "notion"}


def test_tavily_source_classification():
    assert _classify_source("https://nvd.nist.gov/vuln/detail/CVE-2026-1", "CVE") == "cve"
    assert _classify_source("https://github.com/org/repo/issues/42", "Bug") == "github_issue"
    assert _classify_source("https://status.cloud.com/incidents/1", "Outage") == "status_page"
    assert _classify_source("https://docs.python.org/3/", "Docs") == "docs"


def test_composio_simulation_and_live_mock():
    action = RemediationAction(
        action_id="act-1",
        toolkit="slack",
        tool_name="SLACK_SEND_MESSAGE",
        title="Post alert",
        description="desc",
        payload={"channel": "#inc", "text": "hi"},
    )
    svc = ComposioActionService(api_key="", default_user_id="default")
    res = asyncio.run(svc.execute_action(ExecuteActionRequest(action=action, dry_run=True)))
    assert res.status == "simulated"

    # Mock live Composio client execution
    live_svc = ComposioActionService(api_key="ak_test_123", default_user_id="u_1")
    with patch("app.services.composio_actions.Composio") as mock_composio_cls:
        mock_instance = MagicMock()
        mock_instance.tools.execute.return_value = {"ok": True, "ts": "12345"}
        mock_composio_cls.return_value = mock_instance

        live_res = asyncio.run(
            live_svc.execute_action(ExecuteActionRequest(action=action, dry_run=False))
        )
        assert live_res.status == "executed"
        mock_instance.tools.execute.assert_called_once()
