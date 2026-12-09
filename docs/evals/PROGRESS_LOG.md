# CustomBot — Evals Progress Log

> **Purpose:** Running log of every eval-related step taken in this project.
> After each session, every action is recorded: what was done, what the result was, and where we still fall short.
> Goal: measure improvement from zero eval coverage to a production-grade eval pipeline.

---

## Baseline — 2026-12-08

### State of Evals at Start

**What we had:**
- Raw `ChatLog` table storing every Q&A with `response_time_ms`, `retrieved_sources`, `session_id`
- No formal eval pipeline of any kind
- No retrieval quality measurement
- No user feedback mechanism
- No LLM-as-judge
- No golden test set
- No regression suite

**What the system does (for context):**
- Crawls website → chunks (220 words, 40-word overlap) → embeds (MiniLM 384-dim) → stores in Qdrant
- At query time: embeds question → cosine similarity top-3 → RAG prompt → OpenRouter (Nemotron 120B) → Groq fallback (gemma2-9b-it)
- Returns answer + source_chunks (text + page_url)

**Eval coverage score: 0/10**

---

## Identified Eval Gaps (prioritized)

| # | Gap | Severity | Status |
|---|-----|----------|--------|
| 1 | No retrieval score threshold — low-relevance chunks always used | 🔴 High | OPEN |
| 2 | No user feedback (thumbs up/down) | 🔴 High | OPEN |
| 3 | No LLM-as-judge for answer quality | 🔴 High | OPEN |
| 4 | No golden test set / regression suite | 🔴 High | OPEN |
| 5 | No conversation memory — stateless per message | 🟡 Medium | OPEN |
| 6 | Dense-only vector search (no BM25 hybrid) | 🟡 Medium | OPEN |
| 7 | Session limit bug: code checks >=5, error says "3 question limit" | 🟡 Medium | OPEN |

---

## Eval Roadmap — 3 Tiers

### Tier 1 — Backend Only, Quick (1–2 days)
| # | Item | What to build | Status |
|---|------|---------------|--------|
| 1 | **Retrieval Score Threshold** | If best chunk score < 0.45 → reply "I don't have that info" instead of hallucinating. 2 lines in `retrieve_chunks`, 3 in `chat.py` | ✅ LIVE |
| 2 | **Store Retrieval Score in ChatLog** | Add `retrieval_score` column to `chat_logs`. Low-scoring queries expose chunking/crawl failures | ✅ LIVE |

### Tier 2 — User Signal (2–3 days)
| # | Item | What to build | Status |
|---|------|---------------|--------|
| 3 | **Thumbs Up / Down per Answer** | New `MessageFeedback` DB table, `POST /feedback` endpoint, 👍👎 buttons in chat widget UI | OPEN |
| 4 | **Bad Answer Rate in Admin Dashboard** | Per-bot: total messages, % thumbs down, avg retrieval score. Admin panel becomes a quality monitor | OPEN |

### Tier 3 — Automated Quality (1 week)
| # | Item | What to build | Status |
|---|------|---------------|--------|
| 5 | **LLM-as-Judge (Faithfulness Check)** | After answer generated, async LLM call: "is this answer faithful to the context? faithful/partial/hallucinated". Store verdict in `ChatLog` | OPEN |
| 6 | **Golden Test Set Runner** | JSON file of known Q&A pairs per bot. Run before deploys. Track answer quality over time | OPEN |

---

## Session Log

### Session 1 — 2026-12-08

#### What We Did
1. Built comprehensive technical documentation covering entire project architecture, all 7 external services, RAG pipeline, DB schema, API surface, auth, bot customization, session limiting, LLM fallback chain, health monitoring, eval gaps, and all improvements made.
   - Published as HTML artifact: https://claude.ai/artifact/NRgsdAvajVeVqKRVtz2cDA

2. Established this progress log as the foundation for the evals work.

3. Discussed EmailJS — only used in `/contact` page, can be removed in favour of a mailto link. Decision: pending.

#### Result
- Full technical reference doc exists for the first time — useful for interviews and as a ground truth for eval work.
- Clear picture of what needs to be built for evals.

#### How Short We Fell
- **Zero eval code written yet.** All work this session was documentation and planning.
- No retrieval score threshold exists. The bot answers every query regardless of how irrelevant the top-3 chunks are.
- No way to tell if the bot is getting better or worse over time.
- No user signal whatsoever (no thumbs, no ratings).

#### Eval Coverage: 0/10 → 0/10 (no code change yet)

---

### Session 2 — 2026-12-08

#### What We Did
1. Confirmed the 3-tier eval roadmap (6 items across Tier 1/2/3).
2. Built all Tier 1 backend code:
   - `app/services/vector_store.py` — `retrieve_chunks()` now returns `(chunks, metadatas, top_score)`. Qdrant was already returning scores; we were throwing them away.
   - `app/models.py` — added `retrieval_score = Column(Float, nullable=True)` to `ChatLog`.
   - `app/routers/chat.py` — threshold check at 0.45: if top chunk score < 0.45, bot returns "I don't have specific information about that" instead of hallucinating. Score logged to `ChatLog` on every answered query.
   - `app/migrations/add_retrieval_score.py` — one-time migration script to ALTER the live Neon DB table.

3. Decided on a dedicated `/admin/evals` page (not patching admin dashboard) for scalability.

#### Result
- Tier 1 code complete.
- Migration ran successfully — `retrieval_score` column confirmed added to live Neon `chat_logs` table.
- Every future chat query will now have its retrieval score stored.
- Low-relevance queries (score < 0.45) get a clean "I don't know" instead of a hallucinated answer.
- **Pending:** deploy code to Render.

#### How Short We Fell
- Tier 1 is code-complete, migration ran on Neon ✅
- CI pipeline was broken — backend.yml had stale `GEMINI_API_KEY` dummy env var, missing all current service keys (OpenRouter, Groq, Qdrant, HF, Apify, Cloudinary). Fixed.
- Render deploy failed: `ModuleNotFoundError: No module named 'psycopg'` — Neon's `DATABASE_URL` uses `postgresql+psycopg://` (psycopg3) but only `psycopg2-binary` was in requirements.txt. Fixed by adding `psycopg[binary]` to requirements.txt.
- `/admin/evals` page not built yet — scores exist in DB but nowhere to view them.
- Tier 2 (thumbs up/down) and Tier 3 (LLM-as-judge, golden set) not started.
- 0.45 threshold is a guess — needs real data to calibrate.

#### Eval Coverage: 0/10 → 2/10 (retrieval scoring + threshold in code, migration done, CI fixed, Render psycopg3 fixed)

---

### Session 3 — 2026-12-08

#### What We Did
1. Decided on `/admin/evals` as a dedicated scalable page (not patching existing admin dashboard).
2. Read `admin.py` to understand existing endpoint patterns before adding the new evals endpoint.
3. Added `GET /admin/evals` endpoint to `app/routers/admin.py`. Returns: per-bot summaries (avg score, low score %, total messages), worst 20 queries globally, score distribution across 4 buckets (0.0–0.3, 0.3–0.45, 0.45–0.7, 0.7–1.0).
4. Built `frontend/app/admin/evals/page.tsx` — dedicated evals dashboard with: summary cards (total queries, global avg score, below-threshold count, bots tracked), score distribution bar chart, per-bot table with score bars + health status, worst queries table.

#### Result
- `GET /admin/evals` backend endpoint complete.
- `/admin/evals` frontend page complete — shows summary cards, score distribution, per-bot table, worst queries table.
- Pending deploy to Render + Vercel.

#### How Short We Fell
- Not deployed yet — no live data flowing.
- Tier 2 (thumbs up/down) and Tier 3 (LLM-as-judge) not started.

#### Eval Coverage: 2/10 → 4/10 (evals endpoint + dashboard page built)

---

### Session 4 — 2026-12-09

#### What We Did
1. Debugged why `/admin/evals` page showed 404 — `frontend/app/admin/evals/` was untracked (never committed).
2. Debugged why the evals card wasn't visible on `/admin` — `frontend/app/admin/page.tsx` changes were also uncommitted.
3. Debugged HTTP 404 on the evals page data — `app/routers/admin.py` with the `/admin/evals` endpoint was uncommitted.
4. All 3 files committed and pushed — Tier 1 is now fully live.

#### Result
- `/admin/evals` page is live and accessible on Vercel.
- Retrieval Evals card visible on admin dashboard.
- `GET /admin/evals` endpoint live on Render.
- **Tier 1 is fully deployed and complete.**

#### How Short We Fell
- Service health check revealed 4 degraded services: Qdrant (ConnectError), HuggingFace (402), OpenRouter (model unavailable on free), Groq (`gemma2-9b-it` decommissioned).
- Groq model decommission is critical — fallback LLM will fail on live chat queries.
- 0.45 threshold still unvalidated — no real data yet to confirm it's the right cutoff.
- Tier 2 (thumbs up/down) and Tier 3 (LLM-as-judge, golden set) not started.

#### Eval Coverage: 4/10 → 5/10 (Tier 1 fully live)

---

### Session 5 — 2026-12-09

#### What We Did
1. Fixed 500 error on `GET /admin/evals` — invalid SQLAlchemy expression was casting a boolean comparison to FLOAT, which PostgreSQL/psycopg3 rejects. Removed the broken `low_score_count` from the main aggregation query (a separate subquery already handles that count correctly).
2. Confirmed `/admin/evals` dashboard loads successfully in production.

#### Result
- Tier 1 fully live and working end-to-end.
- Dashboard shows zeros — expected, since no chat messages have been sent with the new scoring code deployed yet. Data will populate as users chat.

#### How Short We Fell
- No real data yet to validate the 0.45 threshold.
- Service health shows 4 degraded services: Qdrant (ConnectError), HuggingFace (402), OpenRouter (model unavailable on free), Groq (`gemma2-9b-it` decommissioned). Groq decommission is critical — LLM fallback will fail.
- Tier 2 and Tier 3 not started.

#### Eval Coverage: 5/10 (no change — fix was correctness, not new coverage)

---

### Session 6 — 2026-12-09

#### What We Did
1. Built all Tier 2 backend + frontend:
   - `app/models.py` — added `MessageFeedback` model (`message_feedback` table: `chat_log_id`, `bot_id`, `vote`, `created_at`)
   - `app/schemas.py` — added `chat_log_id: int | None` to `ChatResponse`, added `FeedbackRequest` schema
   - `app/routers/chat.py` — `db.refresh(log_entry)` to get id after commit, return `chat_log_id` in response, added `POST /{bot_id}/feedback` endpoint (upserts vote per message)
   - `app/migrations/add_message_feedback.py` — migration script to create the table on Neon
   - `frontend/app/chat/[botId]/page.tsx` — updated `Message` type with `chat_log_id` + `vote`, added `submitFeedback()` function, added 👍👎 buttons below each assistant message

#### Result
- Pending: migration run + deploy
- After deploy: every bot answer will show 👍👎 buttons; votes stored in `message_feedback` table linked to exact `ChatLog` row

#### How Short We Fell
- `/admin/evals` not yet updated with thumbs down rate per bot (Tier 2 step 4 — pending)
- Tier 3 (LLM-as-judge, golden set) not started
- Groq `gemma2-9b-it` decommission still unresolved

#### Eval Coverage: 5/10 → 6/10 (user feedback signal added — pending deploy)

---

### Session 7 — 2026-12-09

#### What We Did
1. Identified Qdrant cluster was deleted (free tier expiry) — user recreated it on cloud.qdrant.io and updated Render env vars. Qdrant now green.
2. Diagnosed HuggingFace 402 — `router.huggingface.co/hf-inference` now requires paid plan. Fixed by switching to free endpoint `api-inference.huggingface.co`.
3. Diagnosed OpenRouter 404 — `nvidia/nemotron-3-super-120b-a12b:free` removed from free tier. Switched to `meta-llama/llama-3.1-8b-instruct:free`.
4. Confirmed Groq model in code is already `llama-3.1-8b-instant` (correct) — health check UI was showing stale data from before.
5. All fixes pending push to Render.

#### Result
- Qdrant ✅ live
- HF, OpenRouter, Groq fixes written — pending deploy
- Note: since Qdrant cluster was recreated, all existing bots lost their vector index — need to re-crawl each bot to rebuild embeddings

#### How Short We Fell
- Bots need to be re-crawled since the Qdrant cluster was wiped
- HF/OpenRouter/Groq fixes not live yet (not pushed)
- Tier 2 feedback code also not pushed yet

#### Eval Coverage: 6/10 (no change — infrastructure fix session)

---

### Session 8 — 2026-12-09

#### What We Did

1. **Dropped HuggingFace embeddings entirely — switched to OpenRouter Nemotron 3.5 Embed 1B (free)**

   **Why:** HuggingFace's free inference API (`api-inference.huggingface.co`) was returning DNS resolution errors (`[Errno -5] No address associated with hostname`) from Render's servers. The HF model page showed the endpoint had been migrated to their new `InferenceClient` SDK (via `huggingface_hub` library) which now bills usage to the user's HF account — it is no longer free. Two different HF API URLs had already failed in previous sessions. Self-hosting and HF API are both dead ends.

   **What we switched to:** `nvidia/nemotron-3.5-embed-1b:free` via OpenRouter's embeddings endpoint (`POST https://openrouter.ai/api/v1/embeddings`). Verified live at openrouter.ai — 100% uptime over 3 days, single NVIDIA provider, free with no credit required, 33K context window.

   **Dimension change:** MiniLM was 384-dim. Nemotron 3.5 Embed outputs **2048-dim** vectors. More dimensions = more precise semantic fingerprint per chunk = better retrieval quality. `vector_store.py` already auto-detects vector size from the first embedding, so no config change needed in Qdrant.

   **Files changed:**
   - `app/services/embeddings.py` — full rewrite: removed HF API call and `HF_API_TOKEN`/`HF_MODEL` exports. Now uses `OPENROUTER_API_KEY` (already in env) and calls `openrouter.ai/api/v1/embeddings` with `{"model": "nvidia/nemotron-3.5-embed-1b:free", "input": text}`. Response parsed from OpenAI-compatible format `data[0]["embedding"]`. No new env var needed — same OpenRouter key used for LLM calls.
   - `app/routers/health.py` — updated embedding health check: removed HuggingFace section, added `embeddings` check that hits `openrouter.ai/api/v1/embeddings` with the same model. Imports updated from `HF_API_TOKEN, HF_MODEL` → `OPENROUTER_API_KEY, EMBEDDING_MODEL`. Single source of truth preserved.

2. **Consequence: all bots need re-crawling**
   Since the vector dimension changed from 384 to 2048, all existing Qdrant collections are incompatible. Every bot must be re-crawled to rebuild its vector index with the new 2048-dim embeddings. The Qdrant cluster was already wiped (free tier deletion in Session 7), so there is no data loss — the re-crawl was already needed.

#### Result
- HuggingFace dependency fully removed from the codebase
- Embedding service now uses the same OpenRouter API key already configured — one less service to manage
- Health check updated — `huggingface` card replaced with `embeddings` card in the dashboard
- All 3 services (OpenRouter LLM, OpenRouter embeddings, Qdrant) now on a consistent free-tier stack
- **Pending:** commit + push + re-crawl all bots

#### How Short We Fell
- OpenRouter LLM model (`meta-llama/llama-3.1-8b-instruct:free`) still showing 404 — not investigated yet this session
- Groq model (`llama-3.1-8b-instant`) decommissioned August 2026 — still unresolved
- All bots need re-crawling before chatbot is functional
- Tier 2 thumbs up/down not yet deployed (code exists, pending push)

#### Eval Coverage: 6/10 (no change — infrastructure fix session)

---

### Session 9 — 2026-12-09

#### What We Did

1. **Fixed OpenRouter LLM model — switched to `nvidia/nemotron-3-ultra-550b-a55b:free`**

   **Why:** `meta-llama/llama-3.1-8b-instruct:free` was returning 404 "This model is unavailable for free." — it had been pulled from OpenRouter's free tier. Verified on openrouter.ai.

   **Why Nemotron 3 Ultra specifically:** Checked OpenRouter's free models collection (updated December 2026). Nemotron 3 Ultra is ranked #1 by real usage — 4.88 trillion tokens processed in the past week. It is a 550B-parameter MoE frontier model from NVIDIA, 55B active params, 1M context window. Verified live (Playground + Providers section present, no "not currently available" banner). Chosen over `openrouter/free` (auto-router) because that routes to random models — unpredictable quality for a customer-facing chatbot. Pinning a specific strong model gives consistent answer quality. In a RAG system, the LLM's job is primarily to summarize retrieved chunks, so even a slightly weaker model works well, but stronger is always better.

   **Files changed:**
   - `app/services/ai_client.py` — `OPENROUTER_MODEL` changed from `meta-llama/llama-3.1-8b-instruct:free` → `nvidia/nemotron-3-ultra-550b-a55b:free`

2. **Dropped Groq entirely — replaced with second OpenRouter free model as fallback**

   **Why Groq was dropped:** Investigated Groq's models page (console.groq.com/docs/models). Every production model (`llama-3.1-8b-instant`, `llama-3.3-70b-versatile`, etc.) now shows "Enterprise / Contact Sales" — no free developer-plan access remains. Groq is no longer viable as a free fallback.

   **What we replaced it with:** `nvidia/nemotron-3.5-super-vl:free` on OpenRouter — verified live (Playground + Providers active, no "not available" banner, free, 1M context, 120B MoE, released Oct 2026, 3.2T tokens/week = #2 on OpenRouter free rankings). Same API key as primary model, no new env var needed.

   **Architecture after this change:**
   - Primary: `nvidia/nemotron-3-ultra-550b-a55b:free` (550B, #1 free model)
   - Fallback (on 429 or timeout): `nvidia/nemotron-3.5-super-vl:free` (120B, #2 free model)
   - Both on OpenRouter, same key, same endpoint

   **Why two OpenRouter models instead of `openrouter/free` auto-router:** Auto-router picks random models — unpredictable quality for a customer-facing chatbot. Pinning two specific strong models gives consistent answer quality. The fallback only triggers on rate limit or timeout, not on every request.

   **Files changed:**
   - `app/services/ai_client.py` — full refactor: removed `GROQ_API_KEY`, `GROQ_MODEL`, `_call_groq`. Added `OPENROUTER_FALLBACK_MODEL`. Refactored `_call_openrouter` to accept `model` parameter. `generate_answer` now tries primary then fallback, both on OpenRouter.
   - `app/routers/health.py` — replaced Groq check with `openrouter_fallback` check (hits OpenRouter with `OPENROUTER_FALLBACK_MODEL`). Import updated from `GROQ_MODEL` → `OPENROUTER_FALLBACK_MODEL`.

3. **Service stack after this session:**
   - Embeddings: OpenRouter `nvidia/nemotron-3.5-embed-1b:free` ✅
   - LLM primary: OpenRouter `nvidia/nemotron-3-ultra-550b-a55b:free` ✅
   - LLM fallback: OpenRouter `nvidia/nemotron-3.5-super-vl:free` ✅
   - Qdrant: ✅ live
   - Neon Postgres: ✅ live
   - Apify: ✅ live
   - Cloudinary: ✅ live

#### Result
- OpenRouter LLM now points to a confirmed live free model (Nemotron 3 Ultra)
- Groq model ID corrected to best available option
- **Pending:** commit + push all changes (embeddings.py, ai_client.py, health.py, PROGRESS_LOG)
- **Pending:** re-crawl all bots (Qdrant wiped, vector dimensions changed 384→2048)

#### How Short We Fell
- Groq fallback likely still broken — it's Enterprise-only now, no free developer access confirmed
- All bots still need re-crawling before chatbot is functional
- Tier 2 thumbs up/down not yet deployed (code exists, pending push)

#### Eval Coverage: 6/10 (no change — infrastructure fix session)

---

<!-- TEMPLATE FOR NEXT SESSION:
### Session N — YYYY-MM-DD

#### What We Did
-

#### Result
-

#### How Short We Fell
-

#### Eval Coverage: X/10 → Y/10
-->
