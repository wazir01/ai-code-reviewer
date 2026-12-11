"""FastAPI backend for the AI code reviewer.

Run with:  python -m uvicorn api:app --port 8002
"""

import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from reviewer import review_code, MODEL, SEVERITIES, CATEGORIES
from ollama import Client

BASE = Path(__file__).parent
app = FastAPI(title="AI Code Reviewer")
_client = Client(host=os.getenv("OLLAMA_HOST", "http://localhost:11434"))


class ReviewIn(BaseModel):
    code: str
    language: str = "auto"
    model: str | None = None


def _models() -> list[str]:
    try:
        return [m.get("model", "") for m in _client.list().get("models", []) if "embed" not in m.get("model", "")]
    except Exception:
        return []


@app.get("/api/status")
def status():
    models = _models()
    return {
        "ollama": bool(models),
        "models": models,
        "default_model": MODEL,
        "severities": SEVERITIES,
        "categories": CATEGORIES,
    }


@app.post("/api/review")
def review(payload: ReviewIn):
    result = review_code(payload.code, language=payload.language, model=payload.model)
    # counts per severity for the summary bar
    counts = {s: 0 for s in SEVERITIES}
    for f in result.get("findings", []):
        if f.get("severity") in counts:
            counts[f["severity"]] += 1
    result["counts"] = counts
    return result


app.mount("/", StaticFiles(directory=str(BASE / "web"), html=True), name="web")
