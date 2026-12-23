#!/usr/bin/env bash
set -euo pipefail

echo "=== Deploying NebulaSRE NVIDIA GPU Log Clusterer on Nebius AI Cloud ==="
docker build -f Dockerfile.gpu -t nebulasre-gpu-embedder:latest .
docker run -d --gpus all -p 8081:8081 --name nebulasre-gpu-embedder nebulasre-gpu-embedder:latest
echo "GPU Embedder running on :8081. Set NEBIUS_CLOUD_EMBEDDER_URL=http://<NEBIUS_VM_IP>:8081"
