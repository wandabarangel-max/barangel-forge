# barAngel Forge GPU video worker

This worker keeps heavy inference off the Android phone. The phone is the control and export client; GPU jobs run on a remote CUDA host.

## Model selection and actual GPU fit

Read [`MODEL_MATRIX.md`](MODEL_MATRIX.md) before selecting a runtime. The first Kaggle notebook targets Wan 2.2 TI2V-5B. A guarded H3 installer is provided at [`install-h3-preflight.sh`](install-h3-preflight.sh); it refuses to download the 42 GB asset set unless a single GPU has at least 48 GiB VRAM and the worker has 60 GiB free disk. Two T4 GPUs do not automatically pool VRAM. H3 on Kaggle T4 x2 is therefore a preflight/research attempt, not a supported promise.

Seedance is documented as a hosted API adapter, not local weights: [`SEEDANCE_PROVIDER.md`](SEEDANCE_PROVIDER.md). It requires a user's own provider credentials stored server-side.

## Current H3 target

- ComfyUI official MiniMax H3 text-to-video workflow.
- INT8/ConvRot H3 video model, NVFP4/AWQ Qwen3-VL text encoder, INT8 video VAE, FP32 audio VAE, 8-step turbo LoRA and latent upscaler.
- The exact files are downloaded from `Comfy-Org/MiniMax-H3`.
- The model weights are about 42 GB for this selected set. Keep at least 60 GB free for temporary files and future upgrades.
- An H200 141 GB GPU is the safest first validation target from the currently available Hugging Face hardware catalogue. A single 48 GB L40S may work with offload/context windows but must be benchmarked; it is not guaranteed.

## Persistent storage

A private Hugging Face bucket was created for barAngel Forge media:

`hf://buckets/barAngelos/barangel-forge-media`

Mount it read-write as `/data` on a Hugging Face Job or Sandbox. Store model files under `/data/ComfyUI/models` and completed renders under `/data/exports`. The GPU container's local disk is temporary; do not store the only copy there.

## Install

Use a CUDA-enabled PyTorch container and a GPU with adequate VRAM/RAM. Mount the bucket at `/data`, then run:

```bash
bash install-h3-preflight.sh /data
```

The script checks CUDA before downloading weights. It deliberately does not install or start a paid GPU by itself.

## Generation

1. Import the official H3 workflow in ComfyUI: https://github.com/Comfy-Org/workflow_templates/blob/main/templates/video_minimax_h3_t2v.json
2. Save/export it in **API format**.
3. Find the prompt node ID in the exported JSON.
4. Run:

```bash
python generate.py --workflow workflow_api.json --prompt-node NODE_ID \
  --prompt "A live-action Afrofuturist engineering city at golden hour..." \
  --comfy-url http://127.0.0.1:8188 --output /data/exports
```

## Website phone export

The Forge AI Studio now polls ComfyUI job history, previews the completed video and requests a browser download through the secured backend media proxy. On Android Chrome, downloaded files normally appear in Downloads; the browser may ask for confirmation. Browser security does not permit a website to silently write arbitrary files into the phone gallery.

## H3 legal and operational gate

Read the upstream MiniMax H3 Community License and comply with territorial exclusions, acceptable-use rules, attribution, hosted-service safeguards, reporting/mitigation and commercial restrictions. The H3 backend remains locked until its operator has implemented and tested the required safeguards and territory controls. A checkbox is not a substitute for those controls.

## Important separation

The website and backend code can be deployed independently of the GPU worker. Vercel is suitable for the frontend/control plane, not for hosting a persistent 40+ GB model. Kaggle remains a research and evaluation environment, not an always-on production inference host.
