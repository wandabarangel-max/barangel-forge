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
- `AI_FORGE_API_TOKEN` to a strong random token if the API is exposed beyond localhost. Put it in a secret manager/environment variable, never in the static website.

The current static site can open the AI Studio workspace and show model/host setup instructions. Before public multi-user production, add authenticated user sessions, per-user job isolation, durable job metadata, object storage, request quotas, CSRF/origin validation and signed asset URLs. Do not expose an unauthenticated ComfyUI endpoint.

## Production film workflow
Treatment → screenplay → character/location bible → storyboard → short shots → continuity review → dialogue/voice/music → edit and encode. Store prompt, seed, model revision, licence/provenance, settings and output references for every shot.
