#!/usr/bin/env bash
# Build Musically untuk Linux (.deb) — jalankan di Ubuntu/Debian (atau WSL Ubuntu).
# Hasil: native/target/release/bundle/deb/Musically_1.1.7-CxW6_amd64.deb
# Prasyarat terinstall otomatis bila belum ada: Rust, Node.js, dependensi Tauri.
set -euo pipefail
cd "$(dirname "$0")/.."
sudo dpkg --configure -a || true

if ! command -v cargo >/dev/null 2>&1; then
  echo ">> Memasang Rust..."
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
  export PATH="$HOME/.cargo/bin:$PATH"
fi
export PATH="$HOME/.cargo/bin:$PATH"

if ! command -v node >/dev/null 2>&1; then
  echo ">> Memasang Node.js 20..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

# Dependensi Tauri Linux (webkit2gtk-4.1 untuk Ubuntu 24.04+; fallback 4.0)
if ! pkg-config --exists webkit2gtk-4.1; then
  echo ">> Memasang dependensi Tauri..."
  sudo apt-get update
  sudo apt-get install -y build-essential pkg-config libssl-dev libgtk-3-dev \
    librsvg2-dev libayatana-appindicator3-dev patchelf file xdg-utils
  sudo apt-get install -y libwebkit2gtk-4.1-dev || sudo apt-get install -y libwebkit2gtk-4.0-dev
fi

# Backend web mandiri (musically) untuk paket sampingan bila perlu
cargo build --release

cd native
if [ ! -d node_modules ]; then
  npm install
fi
npx tauri build --bundles deb

mkdir -p ../dist
DEB=$(ls -t target/release/bundle/deb/*.deb | head -1)
cp "$DEB" "../dist/Musically-1.1.7-CxW6-Linux-x86_64.deb"
echo ">> Selesai: dist/Musically-1.1.7-CxW6-Linux-x86_64.deb"
