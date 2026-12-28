# barAngel Forge — GPU provider deployment matrix

Hugging Face Spaces are not the GPU host for this architecture. Forge uses a provider-neutral ComfyUI worker interface. The website remains the control plane; GPU notebooks/VMs run inference; persistent object storage keeps completed outputs.

## 1. Kaggle — first test and research worker

Notebook: [BarAngel Forge Kaggle GPU Lab](../kaggle/BarAngel_Forge_Kaggle_GPU_Lab.ipynb)

- Accelerator: GPU T4 x2 where available; enable Internet.
- First model: Wan 2.2 TI2V-5B (text-to-video and image-to-video).
- Run the notebook top to bottom. It checks CUDA, installs ComfyUI, stages the model, starts the UI, and optionally opens a temporary Cloudflare tunnel.
- Exports are copied to `/kaggle/working/forge_exports` and can be downloaded from Kaggle notebook output.
- Model files live in `/tmp` and must be downloaded again after a fresh session unless attached as a Kaggle Dataset.
- Kaggle is session-based and quota-limited. It is not the permanent always-on API host.
- Never use a public temporary tunnel for private source footage or confidential prompts.

To publish the notebook to your own Kaggle account, download the .ipynb file, import it in Kaggle, set GPU + Internet, then run it. To automate publishing with the Kaggle CLI, configure your own Kaggle API token locally and use `kaggle kernels push`; never commit that token.

## 2. Google Colab

Use the same ComfyUI model layout and workflow as Kaggle. Select a GPU runtime, check actual VRAM with `nvidia-smi`, install ComfyUI, download the three Wan 2.2 5B files, then run ComfyUI. Colab runtime availability, storage and quotas depend on account/plan and may disconnect; treat it as a temporary worker. Persist completed videos to Google Drive or object storage before disconnecting.

## 3. RunPod

Use a GPU Pod with a persistent network volume. Recommended profiles:
- Wan 2.2 TI2V-5B: 16 GB VRAM or higher; 24 GB+ is more comfortable.
- Wan 2.2 14B / larger workflows: 48 GB+ depending on quantization, resolution and offloading.
- MiniMax H3: begin validation on 80 GB+ VRAM class (A100 80GB / H100 80GB / H200) and verify the exact ComfyUI graph. Do not assume an 8GB optimisation claim makes every H3 workflow production-ready.

Expose ComfyUI only behind authentication (reverse proxy, private network or provider access controls). Mount persistent storage at `/workspace`; place models in `/workspace/models` and outputs in `/workspace/exports`. Set `COMFYUI_URL` and `AI_FORGE_API_TOKEN` in the Forge backend environment. Keep the API token server-side.

## 4. Vast.ai

Rent a CUDA-ready instance with enough VRAM and disk. Select a maintained PyTorch/ComfyUI image, attach persistent storage if available, and follow the generic Linux install below. Confirm actual GPU model, VRAM, disk, inbound port rules and hourly price before starting. Stop/destroy the instance after jobs complete to avoid idle charges.

## 5. Modal

Use a Modal GPU function or container image for queued, short-lived generation workers, not a public ComfyUI desktop. Package ComfyUI and its workflow into the image, mount a persistent Volume for model caches and outputs, expose a narrow authenticated API, and return job IDs to the Forge backend. Select GPU classes only after benchmarking the model and workflow.

## 6. Local Ubuntu / other CUDA servers

Install NVIDIA drivers and a CUDA-compatible PyTorch build, then use the same ComfyUI model directories and workflow. The Android phone remains a remote control and export client; it does not run these large models locally.

## Model strategy

| Priority | Model | Deployment |
|---|---|---|
| 1 | Wan 2.2 TI2V-5B | Kaggle first, then Colab/RunPod/Vast |
| 2 | MiniMax H3 | High-memory paid GPU worker only after legal/service safeguards |
| 3 | HunyuanVideo 1.5 | Benchmark on 24–48 GB class before enabling |
| 4 | LTX-2.5 | Separate compatible workflow and model cache |
| Hosted option | Seedance 2.0 | Only through a verified official API/contract; not an open-weight install |

## Storage and export contract

Each provider worker should expose these operations through an authenticated gateway:
- submit generation → return `job_id`
- get job status → queued / running / completed / failed
- retrieve preview and final MP4
- upload final MP4 to persistent object storage
- return signed download URL to Forge
- phone export triggers an Android browser download; the user may need to confirm the browser's save prompt.

Do not treat the notebook tunnel as a production gateway. Production workers need authentication, rate limits, job ownership checks, output-size limits, timeouts, and persistent object storage.
