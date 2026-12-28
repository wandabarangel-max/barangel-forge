# barAngel Forge — GPU model matrix

This matrix separates **weights that can be downloaded and run locally** from **hosted models that require a provider API**. A free GPU notebook is temporary compute, not a permanently connected server.

| Model | Local weights | Kaggle T4 x2 | Free Colab GPU | High-memory GPU | Forge route |
|---|---|---:|---:|---:|---|
| Wan 2.2 TI2V-5B | Yes | First target; test short/low-res | If assigned suitable GPU | Yes | ComfyUI |
| Wan 2.1 T2V 1.3B | Yes | Candidate lightweight fallback | If assigned suitable GPU | Yes | ComfyUI |
| LTX-Video 2B | Yes | Candidate; validate memory first | If assigned suitable GPU | Yes | ComfyUI |
| CogVideoX-2B | Yes | Candidate; validate memory first | If assigned suitable GPU | Yes | Diffusers/ComfyUI |
| MiniMax H3 | Yes, licensed weights | **Not a realistic T4 x2 install**; preflight only | Not guaranteed; use only if hardware passes | Recommended; multi-GPU deployment | ComfyUI / SGLang / vLLM / Diffusers |
| Seedance 2.0 | No public weights located | No local install | No local install | Hosted API only | Provider adapter; key required |

## H3 hardware gate

The official MiniMax H3 repository describes a 33B-parameter model, BF16 task checkpoints, and a four-GPU deployment example. The ComfyUI quantized bundle is still roughly 42 GB in the existing Forge worker configuration. The installer must check GPU VRAM and disk before downloading. A Kaggle dual-T4 session has two separate 16 GB devices; the sum of their memory does not automatically become one 32 GB GPU. Do not promise H3 generation on T4 x2.

Use H3 on a free high-memory runtime only if it actually allocates adequate hardware and passes the notebook preflight. Otherwise use Wan/LTX/CogVideoX on Kaggle and save H3 for an H100/H200/A100 multi-GPU host. Free-tier GPU allocation is variable and cannot be reserved by Forge.

## Seedance

Seedance is not an installable Kaggle checkpoint in the official material reviewed. Treat it as a hosted provider integration:
- User supplies their own provider API key through a secure server-side secret manager.
- Forge calls the provider's documented API endpoint.
- Job status and output are polled through the provider API.
- Final video is downloaded into Forge's export pipeline.
- Never place the API key in frontend JavaScript, a notebook committed to GitHub, or a public tunnel.
- Display provider, model version, pricing/credits, region, and data-retention terms before submitting a job.

Do not label a third-party ComfyUI node or API wrapper as locally installed Seedance weights.

## Free GPU environments

- **Kaggle:** best first target for notebook-based Wan testing; sessions are temporary and quota/hardware availability varies.
- **Google Colab Free:** GPUs are free when available, but assignment and limits are dynamic. Google's policy restricts using free managed runtimes primarily as remote web services or distributed workers. Use it as an interactive notebook, not an always-on Forge backend.
- **Other free notebook tiers:** use only where the provider currently offers a GPU at no charge and explicitly permits the intended workload. Do not automate account creation, evade quotas, or keep unattended workers alive.
- **RunPod/Vast.ai/Modal:** potentially useful paid or credit-based workers, not assumed free. Never launch paid instances without the user's explicit budget approval.

## Persistent export design

Every worker should:
1. Run a GPU/storage preflight.
2. Keep model cache separate from output storage.
3. Generate a short validation clip before long jobs.
4. Copy completed MP4s to persistent storage or a downloadable notebook artifact.
5. Return a job ID, model/version, output filename, and checksum to Forge.
6. Let Android download the MP4; Android browser downloads generally go to Downloads, not silently to Gallery.

## Legal gate

Check each model's current licence and the provider's terms before use. MiniMax H3 has a model-specific community licence with territory and commercial conditions; Seedance is hosted and subject to provider terms. A model being downloadable does not automatically grant unrestricted commercial rights.
