

import os
from qdrant_client import AsyncQdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct
from qdrant_client.http.exceptions import UnexpectedResponse
from typing import List, Tuple
import uuid
from dotenv import load_dotenv
load_dotenv()


QDRANT_URL = os.getenv("QDRANT_URL")
QDRANT_API_KEY = os.getenv("QDRANT_API_KEY")

print("QDRANT_URL =", QDRANT_URL)
print("QDRANT_API_KEY =", "SET" if QDRANT_API_KEY else "NOT SET")

# Initialize client
if QDRANT_URL and QDRANT_API_KEY:
    client = AsyncQdrantClient(url=QDRANT_URL, api_key=QDRANT_API_KEY)
else:
    # Local mode for testing
    client = AsyncQdrantClient(":memory:")

COLLECTION_PREFIX = "bot_"

def get_collection_name(bot_id: str) -> str:
    """Get collection name for a bot"""
    return f"{COLLECTION_PREFIX}{bot_id}"

async def init_collection(bot_id: str, vector_size: int = 384):
    """Initialize collection if it doesn't exist"""
    collection_name = get_collection_name(bot_id)
    
    try:
        await client.get_collection(collection_name)
        print(f"Collection {collection_name} already exists")
    except UnexpectedResponse as e:
        # Only treat a true 404 (collection not found) as "needs to be created"
        # Any other status (wrong URL, auth error, etc.) should propagate
        if e.status_code != 404:
            raise
        await client.create_collection(
            collection_name=collection_name,
            vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE)
        )
        print(f"Created collection {collection_name}")

async def add_chunks_to_qdrant(
    bot_id: str,
    texts: List[str],
    embeddings: List[List[float]],
    metadatas: List[dict]
):
    """Add chunks with embeddings to Qdrant"""
    
    # Detect vector size from first embedding
    vector_size = len(embeddings[0])
    await init_collection(bot_id, vector_size)
    
    collection_name = get_collection_name(bot_id)
    
    points = [
        PointStruct(
            id=str(uuid.uuid4()),
            vector=embedding,
            payload={
                "text": text,
                **metadata
            }
        )
        for text, embedding, metadata in zip(texts, embeddings, metadatas)
    ]
    
    await client.upsert(
        collection_name=collection_name,
        points=points
    )
    
    print(f"✅ Added {len(points)} chunks to {collection_name}")

async def retrieve_chunks(
    bot_id: str,
    query_vector: List[float],
    top_k: int = 5
) -> Tuple[List[str], List[dict], float]:
    """Search for similar chunks. Returns (chunks, metadatas, top_score)."""

    collection_name = get_collection_name(bot_id)

    search_result = await client.query_points(
        collection_name=collection_name,
        query=query_vector,
        limit=top_k,
        with_payload=True,
        with_vectors=False,
    )

    chunks = []
    metadatas = []
    top_score = 0.0

    for i, point in enumerate(search_result.points):
        chunks.append(point.payload.get("text", ""))
        metadata = {k: v for k, v in point.payload.items() if k != "text"}
        metadatas.append(metadata)
        if i == 0:
            top_score = float(point.score) if point.score is not None else 0.0

    return chunks, metadatas, top_score

async def delete_collection(bot_id: str):
    """Delete a bot's collection"""
    collection_name = get_collection_name(bot_id)
    
    try:
        await client.delete_collection(collection_name)
        print(f"✅ Deleted collection {collection_name}")
    except Exception as e:
        print(f"⚠️ Could not delete {collection_name}: {e}")