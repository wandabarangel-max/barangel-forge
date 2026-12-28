#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
RUNTIME="$ROOT/runtime"

echo "== barAngel Personal AI Forge installer =="
sudo apt-get update
sudo apt-get install -y git curl ffmpeg python3 python3-venv python3-pip build-essential

if ! command -v ollama >/dev/null 2>&1; then
  curl -fsSL https://ollama.com/install.sh | sh
fi

mkdir -p "$RUNTIME"
if [ ! -d "$RUNTIME/ComfyUI/.git" ]; then
  git clone https://github.com/Comfy-Org/ComfyUI.git "$RUNTIME/ComfyUI"
else
  echo "ComfyUI already cloned; leaving existing checkout untouched."
fi

python3 -m venv "$ROOT/.venv"
"$ROOT/.venv/bin/python" -m pip install --upgrade pip
"$ROOT/.venv/bin/pip" install -r "$ROOT/requirements.txt"

echo "Pulling small starter language model. This download requires internet."
ollama pull qwen2.5:1.5b

echo
echo "Installation finished."
echo "Start API:"
echo "  cd '$ROOT' && source .venv/bin/activate && uvicorn backend.main:app --host 127.0.0.1 --port 8787"
echo "Start ComfyUI in another terminal:"
echo "  cd '$RUNTIME/ComfyUI' && python main.py --listen 127.0.0.1 --port 8188"
echo
echo "Video/image checkpoints are NOT downloaded automatically; select compatible weights for your hardware."
