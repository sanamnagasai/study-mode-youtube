"""Fetch YouTube search and trending via Invidious (no API key)."""

import logging
import httpx

from .config import INVIDIOUS_INSTANCE
from .ml.model import get_classifier

logger = logging.getLogger(__name__)
INVIDIOUS_FALLBACKS = [
    "https://yewtu.be",
    "https://inv.nadeko.net",
    "https://invidious.nerdvpn.de",
]


def _get_thumbnails(obj: dict) -> list[dict]:
    return obj.get("videoThumbnails") or []


def _is_study(title: str) -> bool:
    classifier = get_classifier()
    return classifier.decide(title) == "allow"


def _video_to_study_item(v: dict) -> dict:
    video_id = v.get("videoId", "")
    return {
        "videoId": video_id,
        "title": v.get("title", ""),
        "author": v.get("author", ""),
        "authorId": v.get("authorId", ""),
        "viewCount": v.get("viewCount", 0),
        "lengthSeconds": v.get("lengthSeconds", 0),
        "publishedText": v.get("publishedText", ""),
        "videoThumbnails": _get_thumbnails(v),
        "url": f"https://www.youtube.com/watch?v={video_id}",
    }


def _extract_videos(data: list | dict) -> list[dict]:
    """Extract video objects from Invidious search/trending response."""
    items = data if isinstance(data, list) else (data.get("content", data) if isinstance(data, dict) else [])
    if not isinstance(items, list):
        items = []
    videos = []
    for item in items or []:
        if not isinstance(item, dict):
            continue
        # Search returns type: "video"; trending returns objects with videoId+title
        if item.get("type") == "video" or ("videoId" in item and "title" in item):
            videos.append(item)
    return videos


DEFAULT_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "application/json",
}


def _fetch_json(base_url: str, path: str, params: dict) -> list | dict | None:
    """Try primary and fallback Invidious instances."""
    instances = [base_url.rstrip("/")] + [u.rstrip("/") for u in INVIDIOUS_FALLBACKS if u != base_url.rstrip("/")]
    for base in instances:
        url = f"{base}{path}"
        try:
            with httpx.Client(timeout=15.0, headers=DEFAULT_HEADERS, follow_redirects=True) as client:
                resp = client.get(url, params=params)
                resp.raise_for_status()
                return resp.json()
        except Exception as e:
            logger.debug("Invidious %s failed: %s", base, e)
    return None


def search_study_only(q: str, max_results: int = 30) -> tuple[list[dict], bool]:
    """
    Search YouTube via Invidious, filter to study-only videos.
    Returns (videos, blocked) where blocked=True if no study videos found.
    """
    data = _fetch_json(INVIDIOUS_INSTANCE, "/api/v1/search", {"q": q, "type": "video"})
    if data is None:
        logger.warning("All Invidious instances failed for search")
        return [], False

    raw_videos = _extract_videos(data)
    study_videos = []
    for v in raw_videos:
        title = v.get("title", "")
        if title and _is_study(title):
            study_videos.append(_video_to_study_item(v))
            if len(study_videos) >= max_results:
                break

    blocked = len(raw_videos) > 0 and len(study_videos) == 0
    return study_videos, blocked


def get_study_trending(max_results: int = 24) -> tuple[list[dict], bool]:
    """
    Get trending videos via Invidious, filter to study-only.
    If trending has no study content, fall back to searching "tutorial" to show something.
    """
    data = _fetch_json(INVIDIOUS_INSTANCE, "/api/v1/trending", {"type": "default"})
    raw_videos = _extract_videos(data) if data else []

    study_videos = []
    for v in raw_videos:
        title = v.get("title", "")
        if title and _is_study(title):
            study_videos.append(_video_to_study_item(v))
            if len(study_videos) >= max_results:
                break

    # Trending is mostly entertainment; if no study videos, use education-focused search
    for fallback_query in ["programming tutorial", "python tutorial", "math lecture"]:
        if study_videos:
            break
        study_videos, _ = search_study_only(fallback_query, max_results=max_results)

    return study_videos, False
