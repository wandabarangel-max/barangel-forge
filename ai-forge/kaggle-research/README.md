# Kaggle Research Centre — barAngel AI

This workspace uses Kaggle for permitted research and notebook work, not as a permanent public inference server.

## Permitted workflow
- Research model cards, papers, datasets, benchmarks and reproducible experiments.
- Run bounded notebook experiments using the GPU/CPU quota Kaggle makes available to the account.
- Save notebook outputs, evaluation reports, prompts, metadata and small project artifacts in `/kaggle/working`, then publish/download notebook outputs as permitted by Kaggle.
- Keep provenance: source URL, model revision, dataset licence, notebook commit, hardware, runtime and evaluation metrics.
- Use the Kaggle MCP endpoint in a compatible MCP client for supported Kaggle notebook, dataset, model and competition operations.

## Not this
Do not use Kaggle notebooks as an always-on endpoint, public API, persistent model-serving service, compute-farming relay, or unattended generation backend. Follow current Kaggle Terms, quotas and accelerator rules. A website job must be sent to a separately permitted inference host that supports persistent serving, or run manually in a user-launched notebook.

## Model research order (balanced)
1. **Wan 2.2 TI2V-5B** — first practical video candidate for text/image-to-video shot generation; verify exact GPU availability and checkpoint licence. Official: https://github.com/Wan-Video/Wan2.2
2. **HunyuanVideo-1.5** — alternative image/video generation and super-resolution; official docs state 14GB minimum with offloading. Check the model's full licence and regional restrictions. https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5
3. **LTX-2.5** — advanced synchronized audio/video and multi-shot candidate; 22B family, route to suitable GPU. Code is Apache-2.0, weights use the separate LTX-2.x Community License. https://github.com/Lightricks/LTX-2
4. **ComfyUI** — common workflow orchestration layer; pin versions and import trusted API workflows. https://github.com/Comfy-Org/ComfyUI

## Research checklist
- [ ] Read the official model card and repository licence.
- [ ] Record exact model revision/hash and dataset provenance.
- [ ] Confirm the current Kaggle notebook accelerator and remaining quota.
- [ ] Run a short low-resolution smoke test before a larger experiment.
- [ ] Record peak VRAM/RAM, wall time, output dimensions, frame count and failure rate.
- [ ] Export only allowed outputs; never publish credentials or restricted weights.
- [ ] Compare quality, consistency, latency and resource cost across the same prompts.

## Website integration
The Forge AI Studio can connect to an independently hosted ComfyUI-compatible API through the backend's `COMFY_URL`. Kaggle remains the research notebook environment. The website must not tunnel live inference through Kaggle notebooks.
