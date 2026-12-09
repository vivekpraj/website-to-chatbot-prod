import os
import httpx
from typing import List
from dotenv import load_dotenv

load_dotenv()

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
EMBEDDING_MODEL = "nvidia/nemotron-3.5-embed-1b:free"

async def embed_text(texts: List[str]) -> List[List[float]]:
    if not OPENROUTER_API_KEY:
        raise Exception("OPENROUTER_API_KEY not set in environment variables")

    embeddings = []

    for text in texts:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                "https://openrouter.ai/api/v1/embeddings",
                headers={
                    "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": EMBEDDING_MODEL,
                    "input": text
                }
            )

        if response.status_code != 200:
            raise Exception(f"OpenRouter embedding failed: {response.status_code} - {response.text}")

        result = response.json()

        try:
            vector = result["data"][0]["embedding"]
        except (KeyError, IndexError) as e:
            raise Exception(f"Unexpected response format: {result}") from e

        embeddings.append(vector)

    return embeddings


# -------------------------------------------------
# QUICK LOCAL TEST (run this file directly)
# -------------------------------------------------
if __name__ == "__main__":
    import asyncio

    async def test():
        print("Testing OpenRouter Embedding API...")

        if not OPENROUTER_API_KEY:
            print("❌ Error: OPENROUTER_API_KEY not found in environment!")
            print("Please add it to your .env file:")
            print("OPENROUTER_API_KEY=sk-or-your-key-here")
            return

        print(f"Using model: {EMBEDDING_MODEL}")
        test_text = ["Hello, this is a test sentence."]

        try:
            vectors = await embed_text(test_text)
            print("✅ API working!")
            print("Vector length:", len(vectors[0]))
            print("First 5 values:", vectors[0][:5])
        except Exception as e:
            print(f"❌ Error: {e}")

    asyncio.run(test())
