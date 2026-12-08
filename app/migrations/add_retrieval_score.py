"""
Migration: add retrieval_score column to chat_logs

Run once against your Neon DB:
    python -m app.migrations.add_retrieval_score
"""

import os
import psycopg2
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL not set")

# psycopg2 needs postgresql:// not postgresql+asyncpg://
conn_str = DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://")

conn = psycopg2.connect(conn_str)
conn.autocommit = True
cur = conn.cursor()

cur.execute("""
    ALTER TABLE chat_logs
    ADD COLUMN IF NOT EXISTS retrieval_score FLOAT;
""")

print("✅ retrieval_score column added to chat_logs (or already existed)")

cur.close()
conn.close()
