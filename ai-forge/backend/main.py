import json
import os
import re
from typing import Any

import requests
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware\nfrom fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:1.5b")
COMFY_URL = os.getenv("COMFY_URL", "http://127.0.0.1:8188")
TIMEOUT = int(os.getenv("AI_FORGE_TIMEOUT", "180"))\nAPI_TOKEN = os.getenv("AI_FORGE_API_TOKEN", "").strip()\nALLOWED_ORIGINS = [x.strip() for x in os.getenv("AI_FORGE_ALLOWED_ORIGINS", "https://wandabarangel-max.github.io,http://127.0.0.1:8000,http://localhost:8000").split(",") if x.strip()]

app = FastAPI(
    title="barAngel Personal AI Forge",
    version="0.1.0",
    description="Local-first LLM, film planning and ComfyUI workflow gateway.",
)

# Local development only. Add exact Forge origins when integrating the UI.
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)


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
    for name, url in (("ollama", f"{OLLAMA_URL}/api/tags"), ("comfyui", f"{COMFY_URL}/system_stats")):
        try:
            r = requests.get(url, timeout=4)
            checks[name] = {"online": r.ok, "status": r.status_code}
        except requests.RequestException:
            checks[name] = {"online": False}
    return {"service": "barAngel Personal AI Forge", "model": OLLAMA_MODEL, "checks": checks}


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
                "continuity": "character, wardrobe, props and location continuity"
            }]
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
    raw = ollama_generate(prompt, "You are an expert film director and production planner. Output valid JSON only.")
    candidate = raw.strip()
    candidate = re.sub(r"^\s*```(?:json)?", "", candidate, flags=re.I)
    candidate = re.sub(r"```\s*$", "", candidate).strip()
    try:
        plan = json.loads(candidate)
    except json.JSONDecodeError:
        raise HTTPException(status_code=502, detail={"message": "The model did not return valid JSON. Retry or refine the brief.", "model_output": raw[:5000]})
    if not isinstance(plan, dict) or not isinstance(plan.get("scenes"), list):
        raise HTTPException(status_code=502, detail="Film plan schema is incomplete.")
    return {"approved": False, "plan": plan, "notice": "Review and approve this plan before generating media."}


@app.post("/comfy/queue")
def comfy_queue(body: WorkflowRequest):
    # The workflow is supplied by the user from ComfyUI's API export.
    # No model-generated code is executed by this endpoint.
    try:
        response = requests.post(
            f"{COMFY_URL}/prompt",
            json={"prompt": body.prompt},
            timeout=30,
        )
        response.raise_for_status()
        return response.json()
    except requests.RequestException as exc:
        raise HTTPException(status_code=502, detail=f"ComfyUI queue request failed: {exc}") from exc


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
