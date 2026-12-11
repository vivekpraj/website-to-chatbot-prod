from pydantic import BaseModel, HttpUrl
from typing import Optional, List
from pydantic import BaseModel, EmailStr
from datetime import datetime


# -----------------------------
# BOT CREATION REQUEST
# -----------------------------
class BotCreateRequest(BaseModel):
    website_url: HttpUrl
    bot_name: Optional[str] = None
    greeting_message: Optional[str] = None
    primary_color: Optional[str] = "#2563eb"
    background_color: Optional[str] = "#ffffff"
    text_color: Optional[str] = "#111827"
    logo_url: Optional[str] = None
    show_branding: Optional[bool] = True


# -----------------------------
# BOT CREATION RESPONSE
# -----------------------------
class BotCreateResponse(BaseModel):
    bot_id: str
    chat_url: str
    status: str


# -----------------------------
# CHAT REQUEST
# -----------------------------
class ChatHistoryItem(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str
    chat_history: list[ChatHistoryItem] | None = None


# -----------------------------
# CHAT RESPONSE
# -----------------------------
class SourceChunk(BaseModel):
    text: str
    page_url: str | None = None

class ChatResponse(BaseModel):
    answer: str
    source_chunks: list[SourceChunk]
    chat_log_id: int | None = None


class FeedbackRequest(BaseModel):
    chat_log_id: int
    vote: str  # "up" or "down"


# -----------------------------
# USER SCHEMAS
# -----------------------------
class UserBase(BaseModel):
    email: EmailStr
    name: str


class UserCreate(UserBase):
    password: str   # plain password from client


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(UserBase):
    id: int
    role: str

    class Config:
        from_attributes = True  # for SQLAlchemy integration (Pydantic v2)


# -----------------------------
# TOKEN SCHEMAS
# -----------------------------
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[int] = None
    role: Optional[str] = None

class BotMetrics(BaseModel):
    bot_id: str
    website_url: str
    message_count: int
    created_at: datetime
    status: str
    last_used_at: datetime | None = None

# ---------- ADMIN: USER SUMMARY ----------
class AdminUserSummary(BaseModel):
    id: int
    email: EmailStr
    name: str
    role: str
    bot_count: int
    bot_limit: int
    created_at: datetime

    class Config:
        from_attributes = True


class AdminUserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    bot_limit: Optional[int] = None


# ---------- ADMIN: BOT SUMMARY ----------
class AdminBotSummary(BaseModel):
    bot_id: str
    owner_id: int
    owner_email: EmailStr | None = None
    website_url: str
    status: str
    message_count: int
    created_at: datetime
    last_used_at: datetime | None = None


# ---------- ADMIN: GLOBAL SAAS STATS ----------
class SaaSStats(BaseModel):
    total_users: int
    total_bots: int
    total_messages: int

class BotUpdateRequest(BaseModel):
    bot_name: Optional[str] = None
    greeting_message: Optional[str] = None
    primary_color: Optional[str] = "#2563eb"
    background_color: Optional[str] = "#ffffff"
    text_color: Optional[str] = "#111827"
    logo_url: Optional[str] = None
    show_branding: Optional[bool] = True


class BotSummary(BaseModel):
    bot_id: str
    website_url: str
    status: str
    message_count: int | None = 0
    created_at: datetime
    last_used_at: datetime | None = None
    chat_url: str
    bot_name: Optional[str] = None
    greeting_message: Optional[str] = None
    primary_color: Optional[str] = "#2563eb"
    background_color: Optional[str] = "#ffffff"
    text_color: Optional[str] = "#111827"
    logo_url: Optional[str] = None
    show_branding: Optional[bool] = True

    class Config:
        from_attributes = True