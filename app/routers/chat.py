import logging
import time
import json
from datetime import datetime
from fastapi import Request
import hashlib

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from qdrant_client.http.exceptions import UnexpectedResponse

from app.db import get_db
from app import models, schemas

from app.services.embeddings import embed_text
from app.services.rag import build_rag_prompt, is_greeting
from app.services.ai_client import generate_answer
from app.services.vector_store import retrieve_chunks
from app.services.ai_client import AIQuotaError

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post("/{bot_id}", response_model=schemas.ChatResponse)
async def chat_with_bot(
    bot_id: str,
    payload: schemas.ChatRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """
    Full RAG flow:
    1. Validate bot
    2. Embed query
    3. Fetch relevant chunks from Chroma
    4. Build RAG prompt
    5. Send prompt to Gemini
    6. Return answer + retrieved chunks + page URLs
    7. 🔹 Update metrics & store ChatLog
    """

    start_time = time.time()
    logger.info(f"Chat request received for bot {bot_id}: {payload.message}")

    # 1️⃣ Load bot
    bot = db.query(models.Bot).filter(models.Bot.bot_id == bot_id).first()
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")
    if bot.status != "ready":
        raise HTTPException(status_code=400, detail=f"Bot status is {bot.status}")
    
     # ✅ NEW: Check question limit per session
    # Create session ID from IP + bot_id
    
    client_ip = request.client.host
    session_id = hashlib.md5(f"{client_ip}_{bot_id}".encode()).hexdigest()
    
    # Count messages from this session
    message_count = (
        db.query(models.ChatLog)
        .filter(
            models.ChatLog.bot_id == bot.id,
            models.ChatLog.session_id == session_id
        )
        .count()
    )
    
    if message_count >= 5:
        logger.warning(
            f"Session {session_id} has reached question limit ({message_count}/10) for bot {bot_id}"
        )
        raise HTTPException(
            status_code=429,
            detail="You've reached your 3 question limit. Upgrade for unlimited questions!"
        )


    # 2️⃣ Sanitize user input
    user_input = payload.message.strip()[:500]
    if not user_input:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    # 2b️⃣ Greeting shortcut — no vector search needed
    bot_name = bot.bot_name or "Assistant"
    if is_greeting(user_input):
        greeting_reply = (
            f"Hi! I'm {bot_name}. How can I help you today? "
            f"Feel free to ask me anything about {bot.website_url}."
        )
        return schemas.ChatResponse(answer=greeting_reply, source_chunks=[])

    # 3️⃣ Embed user question
    embeddings = await embed_text([user_input])
    query_vec = embeddings[0]

    # 4️⃣ Retrieve top chunks + metadata from Qdrant
    try:
        chunks, metadatas, top_score = await retrieve_chunks(bot_id, query_vec, top_k=6)
    except UnexpectedResponse as e:
        if "404" in str(e):
            raise HTTPException(
                status_code=404,
                detail="This bot's knowledge base was not found. Please delete and recreate the bot.",
            )
        raise

    if not chunks:
        logger.warning(f"No chunks retrieved from Qdrant for bot {bot_id}")
        raise HTTPException(
            status_code=500, detail="No chunks retrieved from vector database"
        )

    # 4b️⃣ Retrieval score threshold — if best chunk isn't relevant, say so
    RETRIEVAL_THRESHOLD = 0.45
    if top_score < RETRIEVAL_THRESHOLD:
        logger.info(
            f"[EVAL] Low retrieval score {top_score:.3f} for bot {bot_id} — query: '{user_input[:80]}'"
        )
        return schemas.ChatResponse(
            answer="I don't have specific information about that on this website. Try rephrasing or ask something else covered on the site.",
            source_chunks=[],
        )

    logger.info(f"Retrieved {len(chunks)} chunks for RAG context.")

    # 5️⃣ Build RAG prompt (returns system + user separately)
    chat_history = (
        [h.model_dump() for h in payload.chat_history]
        if payload.chat_history else None
    )
    system_prompt, user_message = build_rag_prompt(
        chunks,
        user_input,
        bot_name=bot_name,
        website_url=str(bot.website_url),
        chat_history=chat_history,
    )

    # 6️⃣ Generate final answer
    try:
        answer = await generate_answer(system_prompt, user_message)
    except AIQuotaError:
        raise HTTPException(
            status_code=429,
            detail="AI service is temporarily unavailable. Please try again later.",
    )

    # 7️⃣ Shape source_chunks for response
    source_chunks: list[schemas.SourceChunk] = []
    for text, meta in zip(chunks, metadatas):
        source_chunks.append(
            schemas.SourceChunk(
                text=text,
                page_url=meta.get("page_url") if meta else None,
            )
        )

    # 8️⃣ 🔹 METRICS + LOGGING BLOCK (this is the new part)
    _chat_log_id: int | None = None
    try:
        now = datetime.utcnow()
        duration_ms = int((time.time() - start_time) * 1000)

        # Update bot-level metrics
        bot.message_count = (bot.message_count or 0) + 1
        bot.last_used_at = now

        # Store message log (per Q/A)
        log_entry = models.ChatLog(
            session_id=session_id,
            bot_id=bot.id,
            user_message=payload.message,
            bot_response=answer,
            retrieved_sources=json.dumps(
                [sc.model_dump() for sc in source_chunks]
            ),
            response_time_ms=duration_ms,
            retrieval_score=top_score,
        )

        db.add(log_entry)
        db.commit()
        db.refresh(log_entry)
        db.refresh(bot)
        _chat_log_id = log_entry.id

        logger.info(
            f"[METRICS] bot_id={bot.id} messages={bot.message_count}, "
            f"session={session_id}, session_messages={message_count + 1}/3, "
            f"response_time_ms={duration_ms}"
        )

    except Exception:
        # Don't break the chat if metrics fail
        logger.exception("Failed to update metrics / ChatLog")

    # 9️⃣ Return chatbot reply + context
    return schemas.ChatResponse(
        answer=answer,
        source_chunks=source_chunks,
        chat_log_id=_chat_log_id,
    )


@router.post("/{bot_id}/feedback")
async def submit_feedback(
    bot_id: str,
    payload: schemas.FeedbackRequest,
    db: Session = Depends(get_db),
):
    if payload.vote not in ("up", "down"):
        raise HTTPException(status_code=400, detail="vote must be 'up' or 'down'")

    bot = db.query(models.Bot).filter(models.Bot.bot_id == bot_id).first()
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")

    log = db.query(models.ChatLog).filter(
        models.ChatLog.id == payload.chat_log_id,
        models.ChatLog.bot_id == bot.id,
    ).first()
    if not log:
        raise HTTPException(status_code=404, detail="Message not found")

    existing = db.query(models.MessageFeedback).filter(
        models.MessageFeedback.chat_log_id == payload.chat_log_id
    ).first()
    if existing:
        existing.vote = payload.vote
    else:
        db.add(models.MessageFeedback(
            chat_log_id=payload.chat_log_id,
            bot_id=bot.id,
            vote=payload.vote,
        ))
    db.commit()
    return {"detail": "feedback saved"}
