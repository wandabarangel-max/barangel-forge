# barAngel Personal AI Forge

A personal AI runtime and integration guide for barAngel Forge. The website now includes an AI Studio control surface, balanced video-model registry and Kaggle Research Centre. This backend adds film planning and ComfyUI workflow routing without replacing the existing 3D studio, compiler lab, 30-minute demo film, or MCP server.

## What this subsystem does

- **Personal LLM:** Ollama runs an open-weight language model on your own Linux computer.
- **AI assistant API:** FastAPI exposes local chat and film-planning endpoints.
- **Image/video generation:** ComfyUI runs workflows and models locally. Add model-specific workflow JSON through its UI/API.
- **Film director:** turn a concept into a structured film treatment and shot list; revise it before generation.
- **Kaggle GPU video lab:** an importable notebook installs ComfyUI and Wan 2.2 TI2V-5B on a Kaggle GPU, then saves MP4 exports to notebook output. See `kaggle/BarAngel_Forge_Kaggle_GPU_Lab.ipynb`.
- **Other GPU providers:** deployment notes cover Colab, RunPod, Vast.ai, Modal and local Ubuntu in `gpu-worker/PROVIDERS.md`.
- **Kaggle research bridge:** Kaggle's official remote MCP server can be configured in a compatible MCP client at https://www.kaggle.com/mcp.
- **Safety:** the API binds to localhost, never executes model-generated shell commands, and requires a human to review film plans and ComfyUI workflows.

## Hardware reality

A 4 GB RAM Android phone should be treated as a **remote controller**, not as the machine that runs large video diffusion models. Run the LLM and ComfyUI on a Linux PC or GPU workstation, then access Forge from the phone over a private LAN/VPN. A small quantized LLM may run on a modest computer, but video models generally need substantially more memory and compute. Model requirements vary by model, resolution, frame count, quantization and offload strategy.

## Install on Ubuntu/Linux

From the repository root:

```bash
cd ai-forge
bash install-ubuntu.sh
```

The installer:
1. installs system media/build dependencies;
2. installs Ollama;
3. downloads a small starter chat model (`qwen2.5:1.5b`);
4. creates a Python virtual environment;
5. installs this API;
6. clones ComfyUI into `runtime/ComfyUI` and installs its Python requirements.

The installer does **not** download multi-gigabyte video checkpoints automatically. Choose a model that fits your GPU/VRAM and its licence, then install the weights and matching workflow from the model's official repository. ComfyUI supports model families including Wan, LTX-Video, HunyuanVideo and many image models; availability and hardware needs differ by workflow.

## Start the services

Terminal 1:
```bash
cd ai-forge
source .venv/bin/activate
uvicorn backend.main:app --host 127.0.0.1 --port 8787
```

Terminal 2:
```bash
cd ai-forge/runtime/ComfyUI
python main.py --listen 127.0.0.1 --port 8188
```

Check:
- API health: http://127.0.0.1:8787/health
- API docs: http://127.0.0.1:8787/docs
- ComfyUI: http://127.0.0.1:8188

Keep both services bound to localhost until authentication, TLS and firewall rules are configured. Do not expose these development endpoints directly to the public internet.

## API examples

Chat:
```bash
curl -X POST http://127.0.0.1:8787/chat \
  -H 'Content-Type: application/json' \
  -d '{"message":"Explain how an electric motor works."}'
```

Create a film plan:
```bash
curl -X POST http://127.0.0.1:8787/director/plan \
  -H 'Content-Type: application/json' \
  -d '{"title":"The Watermakers","premise":"An African engineering team develops a resilient water system.","duration_minutes":3,"genre":"Afrofuturist science adventure"}'
```

Queue a ComfyUI workflow:
```bash
curl -X POST http://127.0.0.1:8787/comfy/queue \
  -H 'Content-Type: application/json' \
  --data-binary @workflow-api.json
```

The workflow must be a valid ComfyUI API-format workflow exported from ComfyUI. The API does not invent model node IDs or download weights.

## Recommended production architecture

1. **Forge UI:** existing 3D studio, code lab, film director and media library.
2. **AI gateway:** this FastAPI service; routes requests to Ollama and ComfyUI.
3. **LLM layer:** Ollama local models; optional remote inference providers can be added as adapters.
4. **Media layer:** ComfyUI workflows for images, video, audio, upscaling and 3D.
5. **Film pipeline:** screenplay → treatment → characters/locations → storyboard → shot prompts → generated clips → human review → edit/encode with FFmpeg.
6. **Research layer:** Kaggle MCP, Hugging Face Hub, GitHub and curated datasets, with source/licence metadata.
7. **Storage:** project folders first; add Supabase/object storage only when remote collaboration is needed.

## Film generation strategy

Do not expect one prompt to create a coherent feature film in a single pass. Generate it as a production:
- lock a screenplay and scene breakdown;
- maintain character/location reference sheets;
- create storyboard frames;
- generate short shots with a suitable model;
- review continuity and regenerate weak shots;
- generate narration, dialogue, ambience and music separately;
- assemble and mix with FFmpeg or a professional editor.

Open-source model weights are not all under the same licence. Check commercial-use, attribution, derivative and redistribution terms before publishing or selling generated work.

## Kaggle GPU Lab

The first executable GPU target is the Kaggle notebook at [`kaggle/BarAngel_Forge_Kaggle_GPU_Lab.ipynb`](kaggle/BarAngel_Forge_Kaggle_GPU_Lab.ipynb). It targets Wan 2.2 TI2V-5B because it is a more realistic fit for Kaggle T4-class sessions than the larger H3 model. The notebook installs ComfyUI, downloads model files through ModelScope, provides an optional temporary phone-access tunnel, and exports completed MP4s into `/kaggle/working/forge_exports`. It is prepared but has not yet been run inside the user's Kaggle account.

## Multi-model GPU deployment

The worker model matrix is in [`gpu-worker/MODEL_MATRIX.md`](gpu-worker/MODEL_MATRIX.md). Kaggle remains the first free notebook target for Wan 2.2; Wan 2.1 1.3B, LTX-Video 2B and CogVideoX-2B are candidate lower-footprint model families to validate by short test renders. Actual free GPU assignment and quota vary by provider.

MiniMax H3 has an official local checkpoint, but its current quantized ComfyUI asset set is about 42 GB and the H3 deployment example uses multiple GPUs. Forge now includes a guarded installer (`gpu-worker/install-h3-preflight.sh`) that checks single-GPU VRAM and free disk before downloading. Kaggle T4 x2 should not be described as an H3-ready deployment.

Seedance is available in Forge's architecture as a **hosted provider adapter only**, not as a Kaggle checkpoint. See [`gpu-worker/SEEDANCE_PROVIDER.md`](gpu-worker/SEEDANCE_PROVIDER.md). It needs an API key stored in server-side secrets; no key is committed and no API endpoint or price is guessed.

## Kaggle MCP

Kaggle's official MCP endpoint is `https://www.kaggle.com/mcp`. It exposes Kaggle notebook, competition, dataset, model and benchmark operations in compatible MCP clients. This repository documents the connection; it does not embed Kaggle credentials or claim that ChatGPT's current plugin connection is already active.

See `mcp-servers.example.json` for a Claude Desktop-style configuration. Follow Kaggle's current documentation for other clients: https://www.kaggle.com/docs/mcp.

## Current limits

This is a starter integration, not a claim that models have already been installed on your computer or that a GPU is available. You must run the installer on the target Linux machine, download model weights, and test each workflow. The existing Forge frontend still needs a UI panel wired to these API endpoints. Remote access, login, multi-user isolation, durable job queue, project storage and GPU scheduling are later production tasks.
