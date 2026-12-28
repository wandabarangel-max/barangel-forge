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
1. **MiniMax H3** — lead high-quality reference/audio/video candidate. FL2VA supports text with optional first/last frames; Ref2VA accepts up to 9 images, 3 video clips and 3 audio clips as references. Generates 4–15 second clips at 24 fps with native stereo audio; open weights generate natively at 768p short-side, with a hosted/context-assisted 2K regeneration workflow. Official code/weights: https://github.com/MiniMax-AI/MiniMax-H3 and https://huggingface.co/MiniMaxAI/MiniMax-H3.
   - Licence is **MiniMax H3 Community License**, not Apache/MIT. Its current applicable territory excludes the EU, UK, South Korea and US; outside those territories it grants a royalty-free limited licence subject to acceptable-use and distribution terms. Commercial products must display “MiniMax H3”; products/services over US$20M annual revenue require prior written authorization. Hosted services must implement and maintain safeguards, user terms and reporting/mitigation processes. H3 outputs may not be used to train/improve other AI models. Check the full current agreement before deployment: https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/LICENSE.
   - H3-Context-IR is a hosted preprocessing/orchestration component and the full 2K workflow uses hosted services; locally deployed base checkpoints do not mean the entire pipeline is free.
2. **FreeVideo** — community runtime/optimization for H3: https://github.com/FlashML-org/FreeVideo. The project advertises a low-memory path from 8GB VRAM and 16GB RAM; benchmark on the actual target GPU. FreeVideo's Apache-2.0 code licence does not replace the H3 weights licence.
3. **Seedance 2.0** — optional hosted-only comparison for realistic motion and multimodal reference editing. Official announcement: https://seed.bytedance.com/en/blog/official-launch-of-seedance-2-0/. No public downloadable weights or open model licence were found in the official sources reviewed; do not label it free/open-source or plan local deployment. Check hosted API access, pricing and regional availability.
4. **Wan 2.2 TI2V-5B** — practical text/image-to-video shot candidate; verify exact GPU availability and checkpoint licence. Official: https://github.com/Wan-Video/Wan2.2
5. **HunyuanVideo-1.5** — alternative image/video generation and super-resolution; official docs state 14GB minimum with offloading. Check full licence and regional restrictions. https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5
6. **LTX-2.5** — advanced synchronized audio/video and multi-shot candidate; 22B family, route to suitable GPU. Code is Apache-2.0, weights use separate LTX-2.x Community License. https://github.com/Lightricks/LTX-2
7. **ComfyUI** — common workflow orchestration layer; pin versions and import trusted API workflows. https://github.com/Comfy-Org/ComfyUI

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
