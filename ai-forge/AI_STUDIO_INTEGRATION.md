# AI Studio integration

## Current implementation boundary
- The static Forge PWA remains the primary website and existing Studio/Code/Engineering/MCP workspaces remain untouched.
- The AI Studio tab is a control surface. It does not run diffusion models in the browser or on the Android phone.
- FastAPI provides film planning and job submission. ComfyUI-compatible inference must run on a separately permitted host.
- Kaggle is the Research Centre for notebook experiments, model/dataset discovery and reproducible reports. It is not used as a persistent serving endpoint.

## Configuration
Set these on the backend host:
- `OLLAMA_URL`, `OLLAMA_MODEL` for an optional script/chat LLM.
- `COMFY_URL` to a ComfyUI API endpoint on an eligible inference host.
- `AI_FORGE_ALLOWED_ORIGINS` to a comma-separated list of exact website origins.
- `AI_FORGE_API_TOKEN` to a strong random token if the API is exposed beyond localhost. Put it in a secret manager/environment variable, never in the static website.\n- `MINIMAX_H3_SAFEGUARDS_READY=true` only after user terms, moderation, reporting, repeat-abuse response and operational safeguards are implemented and tested.\n- `MINIMAX_H3_TERRITORY_CONTROLS_READY=true` only after access and output handling are technically restricted to territories permitted by the current H3 Community License. Both flags default to false, so H3 jobs are blocked until the operator has completed these requirements.

The current static site can open the AI Studio workspace and show model/host setup instructions. Before public multi-user production, add authenticated user sessions, per-user job isolation, durable job metadata, object storage, request quotas, CSRF/origin validation and signed asset URLs. Do not expose an unauthenticated ComfyUI endpoint.

## Production film workflow
Treatment → screenplay → character/location bible → storyboard → short shots → continuity review → dialogue/voice/music → edit and encode. Store prompt, seed, model revision, licence/provenance, settings and output references for every shot.

## Added video model integrations

- **MiniMax H3** is now the lead model in the registry. The official FL2VA and Ref2VA checkpoints support text/first-last-frame and multimodal reference-to-video workflows. Import the official ComfyUI templates or use the official inference examples, then make sure the chosen ComfyUI API workflow loads the exact H3 checkpoint and required custom nodes.
- **FreeVideo** is listed as an H3 runtime optimization, not a new checkpoint. Its repository advertises 8GB VRAM / 16GB RAM operation on supported configurations; benchmark rather than assuming that every H3 workflow fits. The runtime's Apache-2.0 code licence does not replace the H3 model licence.
- **Seedance 2.0** is listed as a hosted-only comparison because no public downloadable weights or open model licence were found in the official sources reviewed. It is deliberately not sent to the local ComfyUI queue. Add a separate official provider adapter only after confirming API access, current pricing, regional availability and terms.

### MiniMax H3 licence gate

Before exposing H3 in a multi-user hosted product, review the full current [MiniMax H3 Community License](https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/LICENSE) and acceptable-use policy. The current licence excludes the EU, UK, South Korea and US from its applicable territory; it also requires appropriate user terms and safeguards for hosted generation, prominent “MiniMax H3” UI attribution for commercial products, and prior written authorization if the commercial product/service exceeds US$20M annual revenue. H3 outputs may not be used to train or improve other AI models. Do not treat “open weights” as unrestricted or assume the hosted Context-IR / full 2K workflow is free.
