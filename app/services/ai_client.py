import os
import logging
import httpx

logger = logging.getLogger(__name__)


class AIQuotaError(Exception):
    pass


OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")
SITE_URL = os.getenv("SITE_URL", "https://website-to-chatbot-prod.vercel.app")
SITE_NAME = os.getenv("SITE_NAME", "CustomBot")

# Primary: Nemotron 3 Ultra — #1 free model on OpenRouter (4.88T tokens/week, 550B MoE)
OPENROUTER_MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free"

# Fallback: Nemotron 3.5 Super VL — #2 free model on OpenRouter (3.2T tokens/week, 120B MoE)
OPENROUTER_FALLBACK_MODEL = "nvidia/nemotron-3.5-super-vl:free"

# Keep for backward compat with health.py import
GROQ_MODEL = None


async def _call_openrouter(system_prompt: str, user_message: str, model: str) -> str:
    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": SITE_URL,
        "X-Title": SITE_NAME,
    }
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ],
    }
    async with httpx.AsyncClient() as client:
        response = await client.post(
            url="https://openrouter.ai/api/v1/chat/completions",
            headers=headers,
            json=payload,
            timeout=60,
        )
    response.raise_for_status()
    result = response.json()
    return result["choices"][0]["message"]["content"]


async def generate_answer(system_prompt: str, user_message: str) -> str:
    if not OPENROUTER_API_KEY:
        raise AIQuotaError("No AI provider available — set OPENROUTER_API_KEY")

    # Try primary model
    try:
        return await _call_openrouter(system_prompt, user_message, OPENROUTER_MODEL)
    except httpx.HTTPStatusError as e:
        if e.response.status_code == 429:
            logger.warning(f"OpenRouter rate limited on {OPENROUTER_MODEL} — trying fallback")
        else:
            logger.error(f"OpenRouter error {e.response.status_code}: {e.response.text}")
            raise Exception(f"AI service error: {e.response.status_code}")
    except httpx.ReadTimeout:
        logger.warning(f"OpenRouter timed out on {OPENROUTER_MODEL} — trying fallback")

    # Fallback to second OpenRouter model
    try:
        logger.info(f"Using OpenRouter fallback model: {OPENROUTER_FALLBACK_MODEL}")
        return await _call_openrouter(system_prompt, user_message, OPENROUTER_FALLBACK_MODEL)
    except httpx.HTTPStatusError as e:
        if e.response.status_code == 429:
            raise AIQuotaError("Both OpenRouter models are rate limited")
        logger.error(f"OpenRouter fallback error {e.response.status_code}: {e.response.text}")
        raise Exception(f"OpenRouter fallback error: {e.response.status_code}")
