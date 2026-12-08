from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Boolean, Float
from sqlalchemy.orm import relationship
from datetime import datetime
from .db import Base


# -----------------------------
# USER MODEL
# -----------------------------
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)

    hashed_password = Column(String, nullable=False)

    # Role: superadmin / client
    role = Column(String, default="client")
    bot_limit = Column(Integer, default=1)

    created_at = Column(DateTime, default=datetime.utcnow)

    # One user -> Many bots
    bots = relationship("Bot", back_populates="owner", cascade="all, delete")


# -----------------------------
# BOT MODEL
# -----------------------------
class Bot(Base):
    __tablename__ = "bots"
    __table_args__ = {"extend_existing": True}

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    
    bot_id = Column(String, unique=True, index=True)
    website_url = Column(String, nullable=False)

    status = Column(String, default="processing")
    error_message = Column(String, nullable=True)
    vector_index_path = Column(String, nullable=True)
    
    message_count = Column(Integer, default=0)
    last_used_at = Column(DateTime, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    bot_name = Column(String, nullable=True)
    greeting_message = Column(String, nullable=True)
    primary_color = Column(String, nullable=True, default="#2563eb")
    background_color = Column(String, nullable=True, default="#ffffff")
    text_color = Column(String, nullable=True, default="#111827")
    logo_url = Column(String, nullable=True)
    show_branding = Column(Boolean, default=True)

    owner = relationship("User", back_populates="bots")
# -----------------------------
# CHATSESSION MODEL
# -----------------------------
class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, unique=True, index=True)  # public UUID
    bot_id = Column(Integer, ForeignKey("bots.id", ondelete="CASCADE"))

    created_at = Column(DateTime, default=datetime.utcnow)
    last_active_at = Column(DateTime, default=datetime.utcnow)

    message_count = Column(Integer, default=0)

    # Relationship (optional)
    bot = relationship("Bot")
# -----------------------------
# CHATLOG MODEL
# -----------------------------

class ChatLog(Base):
    __tablename__ = "chat_logs"

    id = Column(Integer, primary_key=True, index=True)

    session_id = Column(String, index=True)    # public session UUID
    bot_id = Column(Integer, ForeignKey("bots.id"))

    user_message = Column(String, nullable=False)
    bot_response = Column(String, nullable=False)

    retrieved_sources = Column(String, nullable=True)  # JSON string of sources

    response_time_ms = Column(Integer, nullable=True)
    retrieval_score = Column(Float, nullable=True)   # top cosine similarity score (0.0–1.0)

    created_at = Column(DateTime, default=datetime.utcnow)

    bot = relationship("Bot")

# -----------------------------
# MESSAGE FEEDBACK MODEL
# -----------------------------
class MessageFeedback(Base):
    __tablename__ = "message_feedback"

    id = Column(Integer, primary_key=True, index=True)
    chat_log_id = Column(Integer, ForeignKey("chat_logs.id", ondelete="CASCADE"), nullable=False)
    bot_id = Column(Integer, ForeignKey("bots.id", ondelete="CASCADE"), nullable=False)
    vote = Column(String, nullable=False)  # "up" or "down"
    created_at = Column(DateTime, default=datetime.utcnow)

    chat_log = relationship("ChatLog")
    bot = relationship("Bot")