#!/usr/bin/env bash
set -euo pipefail

# Install the official ComfyUI MiniMax H3 INT8/NVFP4 text-to-video set.
# Usage: bash install-h3-comfyui.sh [persistent-data-root]
DATA_ROOT="${1:-$PWD/barangel-data}"
COMFY_DIR="${COMFY_DIR:-$DATA_ROOT/ComfyUI}"
MODEL_REPO="Comfy-Org/MiniMax-H3"

mkdir -p "$DATA_ROOT"
if [[ ! -d "$COMFY_DIR/.git" ]]; then
  git clone --depth 1 https://github.com/Comfy-Org/ComfyUI.git "$COMFY_DIR"
else
  git -C "$COMFY_DIR" pull --ff-only
fi

python - <<'PY'
import torch
if not torch.cuda.is_available():
    raise SystemExit("CUDA GPU is not visible. Choose a CUDA-enabled GPU image before installing H3.")
print("GPU:", torch.cuda.get_device_name(0))
print("VRAM GiB:", round(torch.cuda.get_device_properties(0).total_memory / 1024**3, 1))
PY

python -m pip install --upgrade huggingface_hub
python -m pip install -r "$COMFY_DIR/requirements.txt"

# The ComfyUI H3 workflow uses these quantized assets. Model weights remain
# subject to MiniMax's H3 Community License; review it before serving users.
hf download "$MODEL_REPO" \
  "diffusion_models/minimax_h3_fl2va_pruned_int8_convrot.safetensors" \
  "text_encoders/qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors" \
  "vae/minimax_h3_video_vae_int8_convrot.safetensors" \
  "vae/minimax_h3_audio_vae_fp32.safetensors" \
  "loras/minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors" \
  "latent_upscale_models/minimax_h3_latent_upscaler_3d_v1_bf16.safetensors" \
  --local-dir "$COMFY_DIR/models"

cat <<EOF
H3 model files staged under: $COMFY_DIR/models
Next:
  1. Export the official H3 text-to-video workflow as ComfyUI API JSON.
  2. Run: python $DATA_ROOT/generate.py --workflow workflow_api.json --prompt-node <node-id> --prompt "..."
  3. Start ComfyUI with: cd "$COMFY_DIR" && python main.py --listen 0.0.0.0 --port 8188
EOF
