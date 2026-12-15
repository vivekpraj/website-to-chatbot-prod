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

### Session 10 — 2026-12-11

#### What We Did
1. User reported poor chatbot answer quality — answers were not useful even for straightforward questions where the answer was clearly present on the crawled website.
2. Conducted a full code audit of the RAG pipeline (no code changes) to identify root causes. Files read: `chat.py`, `rag.py`, `text_processing.py`, `vector_store.py`, `bots.py`.

#### Issues Found (no fixes applied yet)

**Issue 1 — Bots not re-crawled after Qdrant wipe + embedding dimension change**
- Qdrant cluster was recreated in Session 7 (wiped all vectors)
- Embedding model changed from MiniLM 384-dim → Nemotron 3.5 Embed 2048-dim in Session 8
- Bots have NOT been re-crawled → Qdrant collections may be empty or missing entirely
- Bot may be returning the threshold fallback message ("I don't have specific information...") for every query, or erroring on 404

**Issue 2 — RAG system prompt is too bare-bones**
- Current: `"You are a helpful assistant. Answer questions using ONLY the context provided below."`
- No bot persona, no tone guidance, no instructions to be specific or use the exact wording from the context
- LLM has no instruction to cite which part of the context it used
- No instruction on what to do when the answer is partially in the context

**Issue 3 — Only top 3 chunks retrieved (too few)**
- `retrieve_chunks(bot_id, query_vec, top_k=3)` hardcoded in `chat.py`
- `vector_store.py` default is `top_k=5` but `chat.py` overrides to 3
- For multi-part questions or long answers, 3 chunks of 220 words = ~660 words of context — may not cover the full answer
- With a 1M-context LLM (Nemotron Ultra), there's no cost to passing more chunks

**Issue 4 — Chunk size may be too small (220 words)**
- Chunks are 220 words with 40-word overlap
- A product spec, pricing table, or FAQ answer can easily span more than 220 words
- If the answer spans two chunks, the overlap (40 words) may not carry enough context to bridge them

**Issue 5 — Retrieval threshold (0.45) may be too aggressive**
- Threshold was set as a guess — no real data to validate it
- With the new 2048-dim embedding space, cosine similarity scores may distribute differently than with 384-dim MiniLM
- A correct answer might be getting blocked because its score is 0.43 instead of 0.46

**Issue 6 — No chat history in context**
- Each message is treated as fully independent — no memory of what was asked before
- If user asks a follow-up ("what about the pricing?"), the bot has no context of the previous exchange
- This makes multi-turn conversations useless

#### Result
- No code changed this session — analysis only
- User confirmed bots WERE re-crawled after all recent changes — so Issue 1 is ruled out
- Root cause is Issues 2–6: poor prompt, low top_k, small chunks, unvalidated threshold, no memory
- User approved all 5 planned prompt improvements and opened discussion on what else to add before any code is written

#### Planned prompt improvements (approved, not yet implemented):
1. Bot name + website in persona ("You are [BotName], assistant for [website]")
2. Numbered source blocks in context ([Source 1], [Source 2]...)
3. Explicit rules: be specific, combine sources, use bullet points, don't say "context says", don't fabricate
4. Partial answer handling: answer what's available, note gaps
5. Chat history block: inject last 3-4 turns above context for temporary memory
6. Greeting detection: respond warmly before vector search for "hi", "hello", etc.
7. Hard rule: never invent numbers (prices, dates, phone numbers, addresses)
8. Response length calibration: short Q → one sentence, complex Q → structured list
9. ~~Language matching~~ — DEFERRED, to revisit later
10. Redirect for off-topic questions: steer back to website scope
11. Contact fallback: when answer unavailable, end with "visit [website] or contact us"
12. ~~Source URL in answer~~ — REJECTED (not needed)
13. Anti-repetition: state repeated info once, don't repeat across bullet points
14. Closing engagement line: "Is there anything else you'd like to know about [topic]?"

Config changes approved:
- top_k: 3 → 6 (more context, Nemotron Ultra handles it easily)
- chunk size: 220 → 300 words (complete thoughts, fewer mid-sentence splits)

Discussion complete — implemented in Session 10

#### Implementation Details (all implemented, no deploy yet)

**`app/services/rag.py`** — full rewrite
- New `is_greeting()` helper: detects "hi", "hello", "hey" etc. before vector search
- `build_rag_prompt()` now takes `bot_name`, `website_url`, `chat_history`
- Numbered source blocks: `[Source 1]`, `[Source 2]` in context
- 13 explicit LLM rules covering: specificity, source combining, anti-repetition, no fabrication, no invented numbers, length calibration, off-topic redirect, contact fallback, closing engagement line
- Chat history block injected above context when provided

**`app/schemas.py`**
- Added `ChatHistoryItem` model and `chat_history` field to `ChatRequest`

**`app/routers/chat.py`**
- Greeting shortcut before vector search: returns warm response instantly
- `top_k`: 3 → 6 (doubles context window)
- Passes `bot_name`, `website_url`, `chat_history` to `build_rag_prompt`

**`app/services/text_processing.py`**
- `max_words`: 220 → 300 (larger, more complete chunks)

**`frontend/app/chat/[botId]/page.tsx`**
- Sends last 8 messages (4 turns) as `chat_history` with each request

#### Action Required After Deploy
- Re-crawl ALL bots — chunk size changed from 220 → 300 words, existing vectors are stale
- Use the new Retrain button to do this with one click per bot

#### Bug Fixes (also Session 10)

**Bug 1 — `delete_collection` not awaited (silent data corruption)**
- `bots.py` line 233 (refresh) and line 390 (delete bot) called `delete_collection(bot_id)` without `await`
- Effect: old Qdrant vectors never deleted on retrain — stale/incompatible vectors piled up
- Fix: added `await` in both callsites

**Bug 2 — Playwright fallback threshold too low**
- Fallback only triggered if cheerio returned zero results (`if not results:`)
- SPAs return a JS shell (~88 chars) which passed the `> 50` char check — playwright never triggered
- Fix: added `_is_thin_crawl()` check — triggers playwright if only 1 page AND total chars < 500
- Also added `spa_mode` param to `crawl_website()` for future per-bot SPA toggle (defaults to False)
- NOTE: Full per-bot SPA toggle NOT yet implemented — pending: models.py column, DB migration, schema changes, router wiring, frontend toggle
- Auto-detect is sufficient for most SPAs (covers Shivam Electronics case)

**Bug 4 — DB connection pool exhaustion during long crawls**
- Root cause (layer 1): `run_pipeline` held a DB connection open during the entire crawl; `refresh_bot` was synchronous
- Root cause (layer 2, deeper): `crawl_website` is a synchronous blocking function called directly inside an `async def` background task — this **freezes the entire asyncio event loop** for 2-5 mins during the crawl
- While the event loop is frozen, all status poll requests queue up silently; the moment the crawl finishes, 20-40 requests fire simultaneously, all grabbing DB connections → pool exhausted
- The 60-second gap in logs (embedding succeeded → error) is two 30-second pool timeout waits: one for the pipeline, one for `_mark_bot_failed`
- Fix 1: `run_pipeline` closes DB before each long I/O (crawl, embed) and reopens after
- Fix 2: `refresh_bot` converted to BackgroundTasks — returns immediately
- Fix 3: `_mark_bot_failed()` uses a fresh DB connection — safe even if main session crashed
- Fix 4: `crawl_website` now called via `await asyncio.to_thread(...)` — runs in thread pool, event loop stays free for status polls during the entire crawl
- Fix 5: DB pool size increased from `5+2=7` to `10+5=15` (Neon free tier supports 20 connections)
- Why it never happened before: cheerio was fast (<30s), so event loop was barely blocked; playwright fallback takes 2-5 mins → exposed both bugs

**Bug 3 — `Run` object not subscriptable in `_run_crawl` (introduced in this session)**
- When rewriting `crawler_apify.py`, changed `run.default_dataset_id` (attribute) to `run["defaultDatasetId"]` (dict key)
- Apify client returns a `Run` object, not a dict — caused `TypeError: 'Run' object is not subscriptable`
- Fix: reverted to `run.default_dataset_id`
- Confirmed `await delete_collection` is now working (Qdrant DELETE 200 OK visible in logs)

#### Retrain Button (also implemented in Session 10)
- Backend: `POST /bots/{bot_id}/refresh` already existed (full re-crawl pipeline)
- Frontend: Added "Retrain" button to bot card action bar in `frontend/app/dashboard/page.tsx`
- Shows spinner while API call is in-flight; on success calls `fetchBots()` which triggers existing auto-polling
- Auto-polling shows the crawling → embedding → saving → ready progress bar automatically
- Button disabled while retraining to prevent double-clicks

#### How Short We Fell
- No code changes yet — discussing additional prompt improvements before implementing
- Chunk size (220 words), top_k (3), and threshold (0.45) still untuned
- Conversation memory not yet implemented

#### Eval Coverage: 6/10 (no change)

---

### Session 11 — 2026-12-12

#### What We Did
1. Full landing page redesign — `frontend/app/page.tsx` completely rewritten.
   - **Palette:** `#0c0e0c` (near-black) · `#d8323c` (red) · `#eaebea` (off-white) — authority, power, attention
   - **Font:** Plus Jakarta Sans (400/500/600/700/800) via `next/font/google` — single family, friendly-modern, geometric with human edge
   - **Removed all slop:** animated purple/orange gradient blobs, gradient text, all-caps uppercase hero, `animate-pulse` background, glassmorphism, hover:scale transforms
   - **New hero:** asymmetric 2-col split — copy left, live product preview (browser chrome + chat) right
   - **New copy:** "Paste a URL. Get a chatbot." — specific, direct, sentence case
   - **Added "How it works" section:** 3-step numbered process (Paste URL → Bot live in ~3 min → Retrain in one click)
   - **Bottom CTA:** "Stop answering the same questions. Let your bot handle them."

#### Result
- `frontend/app/page.tsx` rewritten — pending deploy to Vercel

#### How Short We Fell
- Not deployed yet, no live preview tested
- Responsive mobile layout not browser-tested

#### Eval Coverage: 6/10 (no change — UI work only)

#### Logo added (same session)
- User selected Option B: two-tone wordmark "Custom" (white) + "Bot" (red), no icon — cleaner at nav size

#### Sitewide palette & font rollout
- layout.tsx: replaced Geist with Plus Jakarta Sans globally; updated metadata
- globals.css: added CSS custom properties for full brand palette (#0c0e0c, #d8323c, #eaebea + surface ramp)
- login, register, contact, privacy, pricing: full rewrite to brand palette — removed all purple/orange gradients and animated blobs
- dashboard: targeted updates to header, create panel, bot cards, modals, progress bar, submit buttons
- admin/page.tsx, admin/users, admin/bots, admin/analytics, admin/evals: full rewrite to brand palette
- chat/[botId]/page.tsx: intentionally left — uses dynamic bot owner colors (by design)

#### Health check fix — cron timeout
- `app/routers/health.py`: rewrote sequential checks as parallel `asyncio.gather` — was running 5+ blocking HTTP calls one after another; fallback LLM took 35s alone, exceeding cron job timeout; now all 7 checks run concurrently, worst-case time = slowest single check (20s cap)

#### Dead code removal
- `app/services/ai_client.py`: deleted `GROQ_MODEL = None` — comment claimed it was needed for backward compat with health.py but nothing imports it anywhere

#### Build fix
- dashboard/page.tsx line 746: duplicate `style` prop on progress bar div — merged `background` and `width` into single style object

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
