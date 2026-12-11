import os
import logging
from typing import Dict
from apify_client import ApifyClient

logger = logging.getLogger(__name__)


def _run_crawl(client: ApifyClient, run_input: dict) -> Dict[str, str]:
    run = client.actor("apify/website-content-crawler").call(run_input=run_input)
    results = {}
    for item in client.dataset(run["defaultDatasetId"]).iterate_items():
        url = item.get("url")
        text = item.get("text") or item.get("markdown") or item.get("html") or ""
        if url and len(text) > 50:
            results[url] = text
            logger.info(f"[Apify] ✅ Extracted {len(text)} characters from {url}")
    return results


def _is_thin_crawl(results: Dict[str, str]) -> bool:
    """
    Returns True if cheerio clearly got only a JS shell:
    - only 1 page crawled, AND
    - total content under 500 chars (SPA shell with no real text)
    """
    if len(results) > 1:
        return False
    total_chars = sum(len(t) for t in results.values())
    return total_chars < 500


def crawl_website(start_url: str, max_pages: int = 5, spa_mode: bool = False) -> Dict[str, str]:
    """
    Crawl a website using Apify's Website Content Crawler actor.
    - spa_mode=True: use playwright directly (for React/Vue/Angular/hash-route sites)
    - spa_mode=False: try cheerio first; auto-upgrade to playwright if result looks like a JS shell
    """
    logger.info(f"[Apify] Starting crawl at {start_url} (max_pages={max_pages}, spa_mode={spa_mode})")

    client = ApifyClient(os.getenv("APIFY_API_TOKEN"))

    base_input = {
        "startUrls": [{"url": start_url}],
        "maxCrawlPages": max_pages,
        "maxCrawlDepth": 2,
        "ignoreCanonicalUrl": True,
        "maxConcurrency": 3,
        "htmlTransformer": "none",
    }

    if spa_mode:
        logger.info("[Apify] SPA mode — using playwright directly")
        base_input["crawlerType"] = "playwright:firefox"
        results = _run_crawl(client, base_input)
    else:
        base_input["crawlerType"] = "cheerio"
        results = _run_crawl(client, base_input)

        if not results or _is_thin_crawl(results):
            logger.info(
                f"[Apify] Cheerio got thin results ({sum(len(t) for t in results.values())} chars), "
                "retrying with playwright (site may be a SPA)..."
            )
            base_input["crawlerType"] = "playwright:firefox"
            results = _run_crawl(client, base_input)

    logger.info(f"[Apify] Finished crawling. Total pages: {len(results)}")
    return results


# -------------------------------------------------
# 🔍 QUICK LOCAL TEST
# -------------------------------------------------
if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)

    test_url = "https://asynk.in/"
    result = crawl_website(test_url, max_pages=5)

    print(f"\n✅ Crawled {len(result)} pages:")
    for url, text in result.items():
        print(f"  - {url}: {len(text)} chars")
        print(f"    Preview: {text[:100]}...")