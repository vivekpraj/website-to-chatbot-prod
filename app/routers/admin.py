import logging
from typing import List
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, cast, Date

from app.db import get_db
from app import models, schemas
from app.routers.auth import get_current_user
from app.services.vector_store import delete_collection

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin", tags=["admin"])


# ---------------------------------------------------
# Helper: ensure caller is SUPER ADMIN
# ---------------------------------------------------
def ensure_super_admin(current_user: models.User):
    if current_user.role != "super_admin":
        raise HTTPException(status_code=403, detail="Admin access only")


# ---------------------------------------------------
# 1) LIST ALL USERS  (ADMIN ONLY)
# ---------------------------------------------------
@router.get("/users", response_model=List[schemas.AdminUserSummary])
def list_users(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Admin: see all users + how many bots each has.
    """
    ensure_super_admin(current_user)

    users = db.query(models.User).all()
    out: list[schemas.AdminUserSummary] = []

    for u in users:
        bot_count = (
            db.query(models.Bot)
            .filter(models.Bot.user_id == u.id)
            .count()
        )

        out.append(
            schemas.AdminUserSummary(
                id=u.id,
                email=u.email,
                name=u.name,
                role=u.role,
                bot_count=bot_count,
                bot_limit=u.bot_limit or 1,
                created_at=u.created_at,
            )
        )

    return out


# ---------------------------------------------------
# 1b) EDIT USER (ADMIN ONLY)
# ---------------------------------------------------
@router.patch("/users/{user_id}")
def update_user(
    user_id: int,
    payload: schemas.AdminUserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    ensure_super_admin(current_user)

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if payload.name is not None:
        user.name = payload.name
    if payload.role is not None:
        if payload.role not in ("client", "super_admin"):
            raise HTTPException(status_code=400, detail="Role must be 'client' or 'super_admin'")
        user.role = payload.role
    if payload.bot_limit is not None:
        user.bot_limit = payload.bot_limit

    db.commit()
    return {"detail": f"User {user_id} updated"}


# ---------------------------------------------------
# 2) LIST ALL BOTS (ADMIN ONLY)
#    Optional filter: ?owner_id=123
# ---------------------------------------------------
@router.get("/bots", response_model=List[schemas.AdminBotSummary])
def list_bots(
    owner_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Admin: see all bots in the system.
    Optional: filter by owner_id.
    """
    ensure_super_admin(current_user)

    query = db.query(models.Bot)

    if owner_id is not None:
        query = query.filter(models.Bot.user_id == owner_id)

    bots = query.all()
    out: list[schemas.AdminBotSummary] = []

    for b in bots:
        out.append(
            schemas.AdminBotSummary(
                bot_id=b.bot_id,
                owner_id=b.user_id,
                owner_email=b.owner.email if b.owner else None,
                website_url=b.website_url,
                status=b.status,
                message_count=b.message_count or 0,
                created_at=b.created_at,
                last_used_at=b.last_used_at,
            )
        )

    return out


# ---------------------------------------------------
# 3) GLOBAL SAAS METRICS (ADMIN ONLY)
# ---------------------------------------------------
@router.get("/stats", response_model=schemas.SaaSStats)
def get_saas_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Admin: high-level stats for the whole platform.
    """
    ensure_super_admin(current_user)

    total_users = db.query(models.User).count()
    total_bots = db.query(models.Bot).count()

    total_messages = (
        db.query(func.coalesce(func.sum(models.Bot.message_count), 0))
        .scalar()
        or 0
    )

    return schemas.SaaSStats(
        total_users=total_users,
        total_bots=total_bots,
        total_messages=total_messages,
    )

# ---------------------------------------------------
# 4) ANALYTICS (ADMIN ONLY)
# ---------------------------------------------------
@router.get("/analytics")
def get_analytics(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Admin: detailed analytics for the past N days.
    Returns:
    - messages_per_day
    - users_per_day
    - bots_per_day
    - top_bots (by message count)
    - avg_response_time_ms
    - unique_sessions_per_day
    """
    ensure_super_admin(current_user)
 
    since = datetime.utcnow() - timedelta(days=days)
 
    # Messages per day
    messages_per_day_raw = (
        db.query(
            cast(models.ChatLog.created_at, Date).label("date"),
            func.count(models.ChatLog.id).label("count"),
        )
        .filter(models.ChatLog.created_at >= since)
        .group_by(cast(models.ChatLog.created_at, Date))
        .order_by(cast(models.ChatLog.created_at, Date))
        .all()
    )
    messages_per_day = [
        {"date": str(row.date), "count": row.count}
        for row in messages_per_day_raw
    ]
 
    # New users per day
    users_per_day_raw = (
        db.query(
            cast(models.User.created_at, Date).label("date"),
            func.count(models.User.id).label("count"),
        )
        .filter(models.User.created_at >= since)
        .group_by(cast(models.User.created_at, Date))
        .order_by(cast(models.User.created_at, Date))
        .all()
    )
    users_per_day = [
        {"date": str(row.date), "count": row.count}
        for row in users_per_day_raw
    ]
 
    # New bots per day
    bots_per_day_raw = (
        db.query(
            cast(models.Bot.created_at, Date).label("date"),
            func.count(models.Bot.id).label("count"),
        )
        .filter(models.Bot.created_at >= since)
        .group_by(cast(models.Bot.created_at, Date))
        .order_by(cast(models.Bot.created_at, Date))
        .all()
    )
    bots_per_day = [
        {"date": str(row.date), "count": row.count}
        for row in bots_per_day_raw
    ]
 
    # Top 5 bots by message count
    top_bots_raw = (
        db.query(models.Bot)
        .order_by(models.Bot.message_count.desc())
        .limit(5)
        .all()
    )
    top_bots = [
        {
            "bot_id": b.bot_id,
            "website_url": b.website_url,
            "message_count": b.message_count or 0,
            "owner_email": b.owner.email if b.owner else None,
            "last_used_at": b.last_used_at.isoformat() if b.last_used_at else None,
        }
        for b in top_bots_raw
    ]
 
    # Average response time
    avg_response_time = (
        db.query(func.avg(models.ChatLog.response_time_ms))
        .filter(models.ChatLog.created_at >= since)
        .scalar()
    )
 
    # Unique sessions per day
    unique_sessions_per_day_raw = (
        db.query(
            cast(models.ChatLog.created_at, Date).label("date"),
            func.count(func.distinct(models.ChatLog.session_id)).label("count"),
        )
        .filter(models.ChatLog.created_at >= since)
        .group_by(cast(models.ChatLog.created_at, Date))
        .order_by(cast(models.ChatLog.created_at, Date))
        .all()
    )
    unique_sessions_per_day = [
        {"date": str(row.date), "count": row.count}
        for row in unique_sessions_per_day_raw
    ]
 
    return {
        "messages_per_day": messages_per_day,
        "users_per_day": users_per_day,
        "bots_per_day": bots_per_day,
        "top_bots": top_bots,
        "avg_response_time_ms": round(avg_response_time) if avg_response_time else 0,
        "unique_sessions_per_day": unique_sessions_per_day,
    }


# ---------------------------------------------------
# 5) EVALS DASHBOARD DATA (ADMIN ONLY)
# ---------------------------------------------------
@router.get("/evals")
def get_evals(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    ensure_super_admin(current_user)

    THRESHOLD = 0.45

    # Per-bot summary
    bot_rows = (
        db.query(
            models.ChatLog.bot_id,
            func.count(models.ChatLog.id).label("total_messages"),
            func.avg(models.ChatLog.retrieval_score).label("avg_score"),
            func.count(
                func.nullif(
                    (models.ChatLog.retrieval_score < THRESHOLD).cast(models.ChatLog.retrieval_score.type),
                    0
                )
            ).label("low_score_count"),
        )
        .filter(models.ChatLog.retrieval_score.isnot(None))
        .group_by(models.ChatLog.bot_id)
        .all()
    )

    bot_summaries = []
    for row in bot_rows:
        bot = db.query(models.Bot).filter(models.Bot.id == row.bot_id).first()
        total = row.total_messages or 0
        low = (
            db.query(func.count(models.ChatLog.id))
            .filter(
                models.ChatLog.bot_id == row.bot_id,
                models.ChatLog.retrieval_score < THRESHOLD,
                models.ChatLog.retrieval_score.isnot(None),
            )
            .scalar() or 0
        )
        bot_summaries.append({
            "bot_id": bot.bot_id if bot else str(row.bot_id),
            "bot_name": bot.bot_name if bot else None,
            "website_url": bot.website_url if bot else None,
            "total_messages": total,
            "avg_retrieval_score": round(float(row.avg_score), 3) if row.avg_score else None,
            "low_score_count": low,
            "low_score_pct": round((low / total) * 100, 1) if total > 0 else 0,
        })

    # Worst queries globally
    worst_queries_raw = (
        db.query(models.ChatLog)
        .filter(
            models.ChatLog.retrieval_score.isnot(None),
            models.ChatLog.retrieval_score < THRESHOLD,
        )
        .order_by(models.ChatLog.retrieval_score.asc())
        .limit(20)
        .all()
    )

    worst_queries = [
        {
            "user_message": log.user_message,
            "retrieval_score": round(float(log.retrieval_score), 3),
            "bot_id": log.bot_id,
            "created_at": log.created_at.isoformat() if log.created_at else None,
        }
        for log in worst_queries_raw
    ]

    # Score distribution buckets
    all_scores = (
        db.query(models.ChatLog.retrieval_score)
        .filter(models.ChatLog.retrieval_score.isnot(None))
        .all()
    )
    buckets = {"0.0-0.3": 0, "0.3-0.45": 0, "0.45-0.7": 0, "0.7-1.0": 0}
    for (score,) in all_scores:
        s = float(score)
        if s < 0.3:
            buckets["0.0-0.3"] += 1
        elif s < 0.45:
            buckets["0.3-0.45"] += 1
        elif s < 0.7:
            buckets["0.45-0.7"] += 1
        else:
            buckets["0.7-1.0"] += 1

    return {
        "threshold": THRESHOLD,
        "bot_summaries": bot_summaries,
        "worst_queries": worst_queries,
        "score_distribution": buckets,
    }


# ---------------------------------------------------
# 4) DELETE BOT (ADMIN ONLY)
# ---------------------------------------------------
@router.delete("/bots/{bot_id}")
async def admin_delete_bot(
    bot_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Admin: delete any bot + its Chroma index.
    """
    ensure_super_admin(current_user)

    bot = db.query(models.Bot).filter(models.Bot.bot_id == bot_id).first()
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")

    # delete vector store folder
    await delete_collection(bot_id)

    db.delete(bot)
    db.commit()

    return {"detail": f"Bot {bot_id} deleted"}


# ---------------------------------------------------
# 5) DELETE USER (ADMIN ONLY)
# ---------------------------------------------------
@router.delete("/users/{user_id}")
async def admin_delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Admin: delete a user (and their bots via cascade).
    """
    ensure_super_admin(current_user)

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Optionally: delete each bot's Chroma
    for bot in user.bots:
        await delete_collection(bot.bot_id)

    db.delete(user)
    db.commit()

    return {"detail": f"User {user_id} deleted (and their bots)"}


# ---------------------------------------------------
# 6) SET BOT LIMIT FOR USER (ADMIN ONLY)
# ---------------------------------------------------
@router.patch("/users/{user_id}/bot-limit")
def set_user_bot_limit(
    user_id: int,
    bot_limit: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    ensure_super_admin(current_user)

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.bot_limit = bot_limit
    db.commit()

    return {"detail": f"Bot limit for user {user_id} set to {bot_limit}"}
