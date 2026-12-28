#!/usr/bin/env bash
set -euo pipefail

# Guarded installer for the Comfy-Org quantized MiniMax H3 ComfyUI asset set.
# It intentionally refuses small/free notebook GPUs and insufficient disk.
DATA_ROOT="${1:-$PWD/barangel-h3}"
COMFY_DIR="${COMFY_DIR:-$DATA_ROOT/ComfyUI}"
MIN_FREE_GB="${MIN_FREE_GB:-60}"
MIN_GPU_GB="${MIN_GPU_GB:-48}"
MODEL_REPO="Comfy-Org/MiniMax-H3"

mkdir -p "$DATA_ROOT"
python - "$MIN_GPU_GB" "$MIN_FREE_GB" "$DATA_ROOT" <<'PY'
import shutil, subprocess, sys
min_gpu=float(sys.argv[1]); min_disk=float(sys.argv[2]); root=sys.argv[3]
try:
    import torch
except Exception as e:
    raise SystemExit(f"PyTorch is unavailable: {e}")
if not torch.cuda.is_available():
    raise SystemExit("STOP: no CUDA GPU. Select a GPU runtime first.")
devices=[]
for i in range(torch.cuda.device_count()):
    p=torch.cuda.get_device_properties(i)
    gib=p.total_memory/1024**3
    devices.append(gib)
    print(f"GPU {i}: {p.name}: {gib:.1f} GiB")
# Do not add separate GPUs together: a single-device workflow needs enough
# memory on the actual device, while multi-GPU requires explicit parallelism.
largest=max(devices, default=0)
free=shutil.disk_usage(root).free/1024**3
print(f"Largest single GPU: {largest:.1f} GiB; free disk: {free:.1f} GiB")
if largest < min_gpu:
    raise SystemExit(f"STOP: largest GPU has {largest:.1f} GiB; this H3 ComfyUI profile requires at least {min_gpu:.0f} GiB on one GPU. T4 x2 does not pool VRAM.")
if free < min_disk:
    raise SystemExit(f"STOP: only {free:.1f} GiB disk free; need at least {min_disk:.0f} GiB for model files and staging.")
print("Preflight passed. Proceeding with H3 asset install.")
PY

if [[ ! -d "$COMFY_DIR/.git" ]]; then
  git clone --depth 1 https://github.com/Comfy-Org/ComfyUI.git "$COMFY_DIR"
else
  git -C "$COMFY_DIR" pull --ff-only
fi
python -m pip install --upgrade huggingface_hub
python -m pip install -r "$COMFY_DIR/requirements.txt"

hf download "$MODEL_REPO" \
  "diffusion_models/minimax_h3_fl2va_pruned_int8_convrot.safetensors" \
  "text_encoders/qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors" \
  "vae/minimax_h3_video_vae_int8_convrot.safetensors" \
  "vae/minimax_h3_audio_vae_fp32.safetensors" \
  "loras/minimax_h3_fl2v_turbo_8step_v1.0_comfyui_bf16.safetensors" \
  "latent_upscale_models/minimax_h3_latent_upscaler_3d_v1_bf16.safetensors" \
  --local-dir "$COMFY_DIR/models"

echo "H3 assets downloaded. Import the official ComfyUI H3 T2V workflow and run a short validation render."
echo "Official workflow: https://github.com/Comfy-Org/workflow_templates/blob/main/templates/video_minimax_h3_t2v.json"
