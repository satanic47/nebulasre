"""Realistic production incident scenarios for instant testing and demos."""

SAMPLE_INCIDENTS = [
    {
        "id": "k8s-cuda-oom",
        "title": "Inference Pod CrashLoopBackOff: CUDA OOM & vLLM KV-Cache Exhaustion",
        "environment": "production-us-east",
        "service_name": "nemotron-inference-worker",
        "raw_logs": """2026-12-20T01:42:11.102Z ERROR [vllm.engine.async_llm_engine] EngineDeadError: EngineCore encountered a fatal error.
2026-12-20T01:42:11.104Z ERROR [torch.cuda] torch.OutOfMemoryError: CUDA out of memory. Tried to allocate 2.40 GiB. GPU 0 has a total capacity of 79.15 GiB of which 412.50 MiB is free.
2026-12-20T01:42:11.105Z WARN  [vllm.core.block_manager_v2] KV cache usage reached 99.4% (31840/32032 blocks). Preempting 14 running requests.
2026-12-20T01:42:11.210Z ERROR [uvicorn.error] Exception in ASGI application: RuntimeError: CUDA error: an illegal memory access was encountered
2026-12-20T01:42:11.215Z ERROR [torch.cuda] torch.OutOfMemoryError: CUDA out of memory. Tried to allocate 2.40 GiB. GPU 0 has a total capacity of 79.15 GiB of which 412.50 MiB is free.
2026-12-20T01:42:11.490Z CRITICAL [kubelet] Pod nemotron-inference-worker-7d9f8c-x9k2p container inference-server exited with code 137 (OOMKilled)
2026-12-20T01:42:12.004Z WARN  [envoy.upstream] upstream_reset_before_response_started{connection_termination} cluster=nemotron_vllm_cluster
2026-12-20T01:42:12.110Z ERROR [api-gateway] HTTP 503 Service Unavailable on POST /v1/chat/completions (latency=30012ms, retries=3)""",
    },
    {
        "id": "redis-tls-cve",
        "title": "Checkout Auth Latency Spike & Redis 7.2 TLS Handshake Failures",
        "environment": "production-eu-central",
        "service_name": "checkout-session-service",
        "raw_logs": """2026-12-20T01:15:02.311Z ERROR [redis.asyncio] ConnectionError: Error 104 while writing to socket. Connection reset by peer. host=redis-session-primary.internal:6379
2026-12-20T01:15:02.314Z ERROR [ssl] ssl.SSLError: [SSL: UNEXPECTED_EOF_WHILE_READING] EOF occurred in violation of protocol (_ssl.c:1007)
2026-12-20T01:15:02.412Z WARN  [urllib3.connectionpool] Retrying (Retry(total=2, connect=None, read=None)) after connection broken by 'SSLError(SSLEOFError(8, 'EOF occurred in violation of protocol'))'
2026-12-20T01:15:02.519Z ERROR [redis.asyncio] ConnectionError: Error 104 while writing to socket. Connection reset by peer. host=redis-session-primary.internal:6379
2026-12-20T01:15:03.001Z CRITICAL [checkout-api] CircuitBreaker OPEN for redis-session-store: failure_rate=84.2% over 30s window
2026-12-20T01:15:03.220Z ERROR [fastapi] 502 Bad Gateway on POST /api/v2/checkout/confirm (user_impact=high, region=eu-central-1)""",
    },
    {
        "id": "pg-pool-deadlock",
        "title": "Billing Ledger Service: Postgres Connection Pool Exhaustion & Deadlocks",
        "environment": "production-us-west",
        "service_name": "billing-ledger-worker",
        "raw_logs": """2026-12-20T00:58:40.012Z ERROR [sqlalchemy.pool.impl.QueuePool] TimeoutError: QueuePool limit of size 20 overflow 10 reached, connection timed out, timeout 30.00
2026-12-20T00:58:40.125Z ERROR [asyncpg] DeadlockDetectedError: deadlock detected
DETAIL:  Process 4812 waits for ShareLock on transaction 99184210; blocked by process 4899.
Process 4899 waits for ShareLock on transaction 99184205; blocked by process 4812.
2026-12-20T00:58:40.400Z WARN  [celery.worker] Task billing.reconcile_invoices[9a1f2] exceeded soft time limit (120s)
2026-12-20T00:58:40.910Z ERROR [sqlalchemy.pool.impl.QueuePool] TimeoutError: QueuePool limit of size 20 overflow 10 reached, connection timed out, timeout 30.00
2026-12-20T00:58:41.205Z CRITICAL [k8s.readiness] Readiness probe failed: HTTP probe failed with statuscode: 500 on /health/db""",
    },
]
