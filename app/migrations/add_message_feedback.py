"""
One-time migration: create message_feedback table.
Run once: python app/migrations/add_message_feedback.py
"""
import os
import psycopg2
from urllib.parse import urlparse

DATABASE_URL = os.environ["DATABASE_URL"].replace("postgresql+psycopg://", "postgresql://")

r = urlparse(DATABASE_URL)
conn = psycopg2.connect(
    host=r.hostname, port=r.port or 5432,
    dbname=r.path.lstrip("/"), user=r.username, password=r.password,
    sslmode="require",
)
conn.autocommit = True
cur = conn.cursor()

cur.execute("""
    CREATE TABLE IF NOT EXISTS message_feedback (
        id SERIAL PRIMARY KEY,
        chat_log_id INTEGER NOT NULL REFERENCES chat_logs(id) ON DELETE CASCADE,
        bot_id INTEGER NOT NULL REFERENCES bots(id) ON DELETE CASCADE,
        vote VARCHAR(4) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
    );
""")

print("✅ message_feedback table created (or already existed)")
cur.close()
conn.close()
