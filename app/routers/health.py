import os
import asyncio
import httpx
import cloudinary
import cloudinary.api
from fastapi import APIRouter
from fastapi.responses import JSONResponse
from sqlalchemy import text
from app.db import SessionLocal
from app.services.vector_store import client as qdrant_client
from app.services.ai_client import OPENROUTER_MODEL, OPENROUTER_FALLBACK_MODEL
from app.services.embeddings import OPENROUTER_API_KEY, EMBEDDING_MODEL

router = APIRouter()

_LLM_TIMEOUT = 20.0


async def _check_postgres():
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
        return "ok"
    except Exception as e:
        return f"FAIL: {e}"


async def _check_qdrant():
    try:
        await qdrant_client.get_collections()
        return "ok"
    except Exception as e:
        return f"FAIL: {repr(e)}"


async def _check_embeddings():
    try:
        async with httpx.AsyncClient(timeout=10.0) as http:
            r = await http.post(
                "https://openrouter.ai/api/v1/embeddings",
                headers={"Authorization": f"Bearer {OPENROUTER_API_KEY}", "Content-Type": "application/json"},
                json={"model": EMBEDDING_MODEL, "input": "health check"},
            )
        return "ok" if r.status_code == 200 else f"FAIL: {r.status_code} {r.text[:80]}"
    except Exception as e:
        return f"FAIL: {e}"


async def _check_apify():
    try:
        async with httpx.AsyncClient(timeout=10.0) as http:
            r = await http.get(
                "https://api.apify.com/v2/users/me",
                headers={"Authorization": f"Bearer {os.getenv('APIFY_API_TOKEN')}"},
            )
        return "ok" if r.status_code == 200 else f"FAIL: {r.status_code}"
    except Exception as e:
        return f"FAIL: {e}"


async def _check_openrouter(model: str):
    try:
        async with httpx.AsyncClient(timeout=_LLM_TIMEOUT) as http:
            r = await http.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={"Authorization": f"Bearer {os.getenv('OPENROUTER_API_KEY')}", "Content-Type": "application/json"},
                json={"model": model, "messages": [{"role": "user", "content": "hi"}], "max_tokens": 1},
            )
        return "ok" if r.status_code == 200 else f"FAIL: {r.status_code} {r.text[:80]}"
    except Exception as e:
        return f"FAIL: {e}"


async def _check_cloudinary():
    try:
        cloudinary.config(
            cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
            api_key=os.getenv("CLOUDINARY_API_KEY"),
            api_secret=os.getenv("CLOUDINARY_API_SECRET"),
        )
        await asyncio.to_thread(cloudinary.api.ping)
        return "ok"
    except Exception as e:
        return f"FAIL: {e}"


@router.get("/health")
async def deep_health_check():
    checks = await asyncio.gather(
        _check_postgres(),
        _check_qdrant(),
        _check_embeddings(),
        _check_apify(),
        _check_openrouter(OPENROUTER_MODEL),
        _check_openrouter(OPENROUTER_FALLBACK_MODEL),
        _check_cloudinary(),
    )
    keys = ["neon_postgres", "qdrant", "embeddings", "apify", "openrouter", "openrouter_fallback", "cloudinary"]
    results = dict(zip(keys, checks))
    all_ok = all(v == "ok" for v in results.values())
    return JSONResponse(
        content={"status": "healthy" if all_ok else "degraded", "services": results},
        status_code=200 if all_ok else 503,
    )
