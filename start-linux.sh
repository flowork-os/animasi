#!/usr/bin/env bash
set -euo pipefail

# FLOW-ANIMATION — Linux Desktop Launcher
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

REBUILD=0
if [[ "${1:-}" == "--rebuild" ]]; then
  REBUILD=1
fi

echo "=== FLOW-ANIMATION Desktop Launcher (Linux) ==="

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js belum terpasang."
  echo "Silakan pasang Node.js LTS (v18+) dulu, lalu jalankan kembali ./start-linux.sh"
  echo "Contoh Ubuntu/Debian: curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash - && sudo apt install -y nodejs"
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if (( NODE_MAJOR < 18 )); then
  echo "[ERROR] Node.js versi $NODE_MAJOR terlalu lama. Minimal butuh Node.js v18+."
  exit 1
fi

if [[ ! -d "$ROOT_DIR/node_modules" ]]; then
  echo "[1/3] Memasang dependensi (npm install)..."
  npm install
fi

echo "[2/3] Memindai plugin & folder musik (public/music/)..."
node scripts/sync-plugins.mjs
node scripts/sync-music.mjs

if [[ "$REBUILD" -eq 1 || ! -f "$ROOT_DIR/dist/index.html" ]]; then
  echo "[3/3] Membangun versi produksi (npm run build)..."
  npm run build
else
  echo "[3/3] Menggunakan build dist/ yang sudah ada (tambah --rebuild jika kode diubah)."
fi

exec node scripts/desktop-server.mjs --open
