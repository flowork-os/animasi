#!/usr/bin/env bash
set -euo pipefail

# Pasang shortcut menu aplikasi Linux (FLOW-ANIMATION.desktop)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
APP_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
DESKTOP_FILE="$APP_DIR/flow-animation.desktop"

chmod +x "$ROOT_DIR/start-linux.sh" "$SCRIPT_DIR/install-linux-desktop.sh"
mkdir -p "$APP_DIR"

cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=FLOW-ANIMATION
Comment=Studio Peta 3D & Simulator Edukasi Desktop
Exec=bash -c '"$ROOT_DIR/start-linux.sh"; echo ""; read -rp "Tekan Enter untuk menutup..." _'
Icon=$ROOT_DIR/public/icon.svg
Path=$ROOT_DIR
Terminal=true
Categories=AudioVideo;Graphics;Game;Education;
EOF

chmod +x "$DESKTOP_FILE"

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APP_DIR" >/dev/null 2>&1 || true
fi

if [[ -d "$HOME/Desktop" ]]; then
  cp "$DESKTOP_FILE" "$HOME/Desktop/FLOW-ANIMATION.desktop"
  chmod +x "$HOME/Desktop/FLOW-ANIMATION.desktop"
  if command -v gio >/dev/null 2>&1; then
    gio set "$HOME/Desktop/FLOW-ANIMATION.desktop" metadata::trusted true >/dev/null 2>&1 || true
  fi
  echo "[OK] Shortcut Desktop dibuat: $HOME/Desktop/FLOW-ANIMATION.desktop"
fi

echo "[OK] Menu aplikasi Linux dipasang: $DESKTOP_FILE"
echo "Sekarang kamu bisa membuka FLOW-ANIMATION langsung dari menu aplikasi atau Desktop!"
