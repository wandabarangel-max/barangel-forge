import json
import os
import re
from typing import Any

import requests
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:1.5b")
COMFY_URL = os.getenv("COMFY_URL", "http://127.0.0.1:8188").rstrip("/")
TIMEOUT = int(os.getenv("AI_FORGE_TIMEOUT", "180"))
API_TOKEN = os.getenv("AI_FORGE_API_TOKEN", "").strip()
MINIMAX_H3_SAFEGUARDS_READY = os.getenv("MINIMAX_H3_SAFEGUARDS_READY", "false").lower() == "true"
MINIMAX_H3_TERRITORY_CONTROLS_READY = os.getenv("MINIMAX_H3_TERRITORY_CONTROLS_READY", "false").lower() == "true"
ALLOWED_ORIGINS = [
    item.strip()
    for item in os.getenv(
        "AI_FORGE_ALLOWED_ORIGINS",
        "https://wandabarangel-max.github.io,http://127.0.0.1:8000,http://localhost:8000",
    ).split(",")
    if item.strip()
]

app = FastAPI(
    title="barAngel Personal AI Forge",
    version="0.2.0",
    description="Film planning and ComfyUI workflow gateway for barAngel Forge.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.middleware("http")
async def require_api_token(request: Request, call_next):
    # Set AI_FORGE_API_TOKEN before exposing this API publicly.
    if API_TOKEN and request.url.path not in {"/health", "/models", "/docs", "/openapi.json"}:
        if request.headers.get("authorization", "") != f"Bearer {API_TOKEN}":
            return JSONResponse(status_code=401, content={"detail": "Valid backend bearer token required."})
    return await call_next(request)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=12000)
    system: str = Field(
        default="You are barAngel, a helpful personal AI assistant. Be clear, creative and honest.",
        max_length=6000,
    )


class FilmRequest(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    premise: str = Field(min_length=10, max_length=5000)
    duration_minutes: int = Field(default=3, ge=1, le=180)
    genre: str = Field(default="cinematic adventure", max_length=120)


class WorkflowRequest(BaseModel):
    prompt: dict[str, Any]
    model_id: str = Field(default="minimax-h3", max_length=80)
    h3_terms_accepted: bool = False


def ollama_generate(prompt: str, system: str = "") -> str:
    try:
        response = requests.post(
            f"{OLLAMA_URL}/api/chat",
            json={
                "model": OLLAMA_MODEL,
                "stream": False,
                "messages": [
                    {"role": "system", "content": system or "You are barAngel, a creative and technical assistant."},
                    {"role": "user", "content": prompt},
                ],
                "options": {"temperature": 0.7},
            },
            timeout=TIMEOUT,
        )
        response.raise_for_status()
        return response.json()["message"]["content"]
    except requests.RequestException as exc:
        raise HTTPException(status_code=502, detail=f"Local LLM unavailable: {exc}") from exc
    except (KeyError, ValueError) as exc:
        raise HTTPException(status_code=502, detail="Unexpected response from Ollama.") from exc


@app.get("/health")
def health():
    checks = {}
    for name, url in (
        ("ollama", f"{OLLAMA_URL}/api/tags"),
        ("comfyui", f"{COMFY_URL}/system_stats"),
    ):
        try:
            response = requests.get(url, timeout=4)
            checks[name] = {"online": response.ok, "status": response.status_code}
        except requests.RequestException:
            checks[name] = {"online": False}
    return {"service": "barAngel Personal AI Forge", "model": OLLAMA_MODEL, "checks": checks}


@app.get("/models")
def models():
    return {
        "video_models": [
            {
                "id": "minimax-h3",
                "name": "MiniMax H3",
                "role": ["text-to-video", "first-last-frame-to-video", "reference-to-video", "native-audio-video"],
                "repository": "https://github.com/MiniMax-AI/MiniMax-H3",
                "weights": "https://huggingface.co/MiniMaxAI/MiniMax-H3",
                "status": "Primary candidate; Community License and hosted-service safeguards required",
            },
            {
                "id": "freevideo-minimax-h3",
                "name": "FreeVideo optimized H3 runtime",
                "role": ["local-inference-optimization"],
                "repository": "https://github.com/FlashML-org/FreeVideo",
                "status": "Community runtime; advertised 8GB VRAM/16GB RAM is hardware-dependent",
            },
            {
                "id": "seedance-2.0-hosted",
                "name": "Seedance 2.0 (hosted)",
                "role": ["multimodal-audio-video", "multi-shot"],
                "repository": "https://seed.bytedance.com/en/blog/official-launch-of-seedance-2-0/",
                "status": "Proprietary hosted option; no public weights found in official sources reviewed",
            },
            {
                "id": "wan2.2-ti2v-5b",
                "name": "Wan 2.2 TI2V-5B",
                "role": ["text-to-video", "image-to-video"],
                "repository": "https://github.com/Wan-Video/Wan2.2",
                "status": "Workflow must be installed on inference host",
            },
            {
                "id": "ltx-2.5",
                "name": "LTX-2.5",
                "role": ["audio-video", "multi-shot"],
                "repository": "https://github.com/Lightricks/LTX-2",
                "status": "Advanced GPU host; separate community weights licence",
            },
            {
                "id": "hunyuanvideo-1.5",
                "name": "HunyuanVideo-1.5",
                "role": ["text-to-video", "image-to-video", "upscaling"],
                "repository": "https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5",
                "status": "GPU host with offload; review regional licence",
            },
        ],
        "orchestrator": "ComfyUI",
        "kaggle_role": "Research, datasets, notebook experiments and permitted artifacts; not persistent inference hosting",
    }


@app.post("/chat")
def chat(body: ChatRequest):
    return {"model": OLLAMA_MODEL, "reply": ollama_generate(body.message, body.system)}


@app.post("/director/plan")
def director_plan(body: FilmRequest):
    schema = {
        "title": body.title,
        "genre": body.genre,
        "duration_minutes": body.duration_minutes,
        "logline": "one sentence",
        "visual_language": ["palette", "lighting", "camera language"],
        "characters": [{"name": "name", "description": "visual and story description"}],
        "scenes": [{
            "scene": 1,
            "heading": "INT./EXT. LOCATION - TIME",
            "purpose": "dramatic purpose",
            "duration_seconds": 30,
            "action": "what happens",
            "dialogue": [{"character": "name", "line": "dialogue"}],
            "shots": [{
                "shot": 1,
                "duration_seconds": 6,
                "framing": "wide/medium/close-up",
                "camera": "movement and lens feel",
                "visual_prompt": "detailed prompt for the video model",
                "negative_prompt": "unwanted artifacts",
                "continuity": "character, wardrobe, props and location continuity",
            }],
        }],
        "sound_design": ["ambience", "effects", "music direction"],
    }
    prompt = (
        "Act as a professional screenwriter, cinematographer and film director. "
        "Create a producible shot-by-shot film plan. Keep character appearance, wardrobe, "
        "props and locations consistent. Break the film into short shots suitable for current "
        "AI video models; do not claim one model can render the entire feature in one pass. "
        "Return ONLY valid JSON matching this shape, with no markdown. "
        f"Target JSON shape: {json.dumps(schema)}\n"
        f"Film title: {body.title}\nGenre: {body.genre}\n"
        f"Target duration: {body.duration_minutes} minutes\nPremise: {body.premise}"
    )
    raw = ollama_generate(
        prompt,
        "You are an expert film director and production planner. Output valid JSON only.",
    )
    candidate = raw.strip()
    candidate = re.sub(r"^\s*```(?:json)?", "", candidate, flags=re.I)
    candidate = re.sub(r"```\s*$", "", candidate).strip()
    try:
        plan = json.loads(candidate)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=502,
            detail={"message": "The model did not return valid JSON. Retry or refine the brief.", "model_output": raw[:5000]},
        ) from exc
    if not isinstance(plan, dict) or not isinstance(plan.get("scenes"), list):
        raise HTTPException(status_code=502, detail="Film plan schema is incomplete.")
    return {
        "approved": False,
        "plan": plan,
        "notice": "Review and approve this plan before generating media.",
    }


@app.post("/comfy/queue")
def comfy_queue(body: WorkflowRequest):
    # Model selection is recorded as job metadata. The supplied ComfyUI graph
    # must contain the matching model loader/checkpoint and custom nodes.
    if body.model_id in {"minimax-h3", "freevideo-minimax-h3"}:
        if not (MINIMAX_H3_SAFEGUARDS_READY and MINIMAX_H3_TERRITORY_CONTROLS_READY):
            raise HTTPException(status_code=503, detail="MiniMax H3 generation is locked until the operator configures and tests required hosted-service safeguards and territorial controls.")
        if not body.h3_terms_accepted:
            raise HTTPException(status_code=403, detail="Review and accept the MiniMax H3 Community License before submitting an H3 workflow.")
    if body.model_id == "seedance-2.0-hosted":
        raise HTTPException(status_code=400, detail="Seedance 2.0 is a hosted proprietary option, not a local ComfyUI checkpoint. Connect an authorized official provider integration separately.")
    allowed = {"minimax-h3", "freevideo-minimax-h3", "wan2.2-ti2v-5b", "hunyuanvideo-1.5", "ltx-2.5"}
    if body.model_id not in allowed:
        raise HTTPException(status_code=400, detail="Unknown or unsupported local model target.")
    try:
        response = requests.post(
            f"{COMFY_URL}/prompt",
            json={"prompt": body.prompt},
            timeout=30,
        )
        response.raise_for_status()
        return {"target_model": body.model_id, "queue": response.json(), "notice": "The selected model is job metadata only; ensure the supplied ComfyUI workflow loads the matching model, weights and nodes."}
    except requests.RequestException as exc:
        raise HTTPException(status_code=502, detail=f"ComfyUI queue request failed: {exc}") from exc


@app.get("/comfy/view")
def comfy_view(filename: str, subfolder: str = "", file_type: str = "output"):
    # Proxy generated media through the authenticated Forge API. Restrict paths
    # to simple relative names so this endpoint cannot read arbitrary host files.
    if not re.fullmatch(r"[A-Za-z0-9_. -]{1,180}", filename) or filename in {".", ".."}:
        raise HTTPException(status_code=400, detail="Invalid media filename.")
    if subfolder and (
        not re.fullmatch(r"[A-Za-z0-9_./ -]{1,240}", subfolder)
        or any(part in {"", ".", ".."} for part in subfolder.split("/"))
    ):
        raise HTTPException(status_code=400, detail="Invalid media subfolder.")
    if file_type not in {"output", "temp"}:
        raise HTTPException(status_code=400, detail="Unsupported ComfyUI media type.")
    try:
        upstream = requests.get(
            f"{COMFY_URL}/view",
            params={"filename": filename, "subfolder": subfolder, "type": file_type},
            stream=True,
            timeout=(10, 120),
        )
        if not upstream.ok:
            upstream.close()
            raise HTTPException(status_code=upstream.status_code, detail="ComfyUI media is not ready.")
        media_type = upstream.headers.get("content-type", "application/octet-stream")
        safe_name = re.sub(r"[^A-Za-z0-9_.-]", "_", filename)
        return StreamingResponse(
            upstream.iter_content(chunk_size=1024 * 256),
            media_type=media_type,
            headers={"Content-Disposition": f'attachment; filename="{safe_name}"'},
        )
    except requests.RequestException as exc:
        raise HTTPException(status_code=502, detail=f"ComfyUI media retrieval failed: {exc}") from exc


@app.get("/comfy/history/{prompt_id}")
def comfy_history(prompt_id: str):
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", prompt_id):
        raise HTTPException(status_code=400, detail="Invalid job ID.")
    try:
        response = requests.get(f"{COMFY_URL}/history/{prompt_id}", timeout=15)
        response.raise_for_status()
        return response.json()
    except requests.RequestException as exc:
        raise HTTPException(status_code=502, detail=f"ComfyUI history request failed: {exc}") from exc
