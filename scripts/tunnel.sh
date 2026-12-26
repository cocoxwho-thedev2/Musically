#!/usr/bin/env bash
# Musically 1.0.9-CxW6 - tunnel Cloudflare gratis (Linux/macOS, nanti)
# Pakai: bash scripts/tunnel.sh [port] [nama-tunnel-opsional]
set -euo pipefail
PORT="${1:-8080}"
TUNNEL="${2:-}"
cd "$(dirname "$0")/.."

if ! curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
  EXE="./target/release/musically"
  [ -x "$EXE" ] || EXE="./musically"
  [ -x "$EXE" ] || { echo "binary musically tidak ditemukan. Build dulu: cargo build --release" >&2; exit 1; }
  echo "Backend belum jalan - memulai ${EXE} di port ${PORT} ..."
  PORT="$PORT" MUSICALY_HOST=127.0.0.1 nohup "$EXE" >/dev/null 2>&1 &
  for _ in $(seq 1 50); do
    curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1 && break
    sleep 0.4
  done
fi
echo "Musically lokal sehat di http://127.0.0.1:${PORT}"

command -v cloudflared >/dev/null 2>&1 || {
  echo "cloudflared belum terpasang: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/" >&2
  exit 1
}

if [ -n "$TUNNEL" ]; then
  exec cloudflared tunnel run "$TUNNEL"
else
  exec cloudflared tunnel --url "http://127.0.0.1:${PORT}" --no-autoupdate
fi
