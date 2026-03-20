"""Fetch YouTube videos via Piped API (no key) or YouTube Data API (with key)."""

import logging
import re

import httpx

from .config import PIPED_API, YOUTUBE_API_KEY
from .ml.model import get_classifier

logger = logging.getLogger(__name__)


def _is_study(title: str) -> bool:
    classifier = get_classifier()
    return classifier.decide(title) == "allow"


def _video_id_from_url(url: str) -> str:
    if not url:
        return ""
    m = re.search(r"[?&]v=([^&]+)", url)
    return m.group(1) if m else ""


def _piped_to_study_item(item: dict) -> dict:
    """Convert Piped API item to our StudyVideo schema."""
    url = item.get("url", "")
    video_id = item.get("videoId") or _video_id_from_url(url)
    if not video_id and url:
        if "v=" in url:
            video_id = url.split("v=", 1)[1].split("&")[0]
        elif url.startswith("/watch?v="):
            video_id = url[9:].split("&")[0]
    youtube_url = f"https://www.youtube.com/watch?v={video_id}"

    thumbnails = []
    thumb = item.get("thumbnail") or item.get("thumbnailUrl")
    if thumb:
        thumbnails.append({"url": thumb, "quality": "medium", "width": 320, "height": 180})

    return {
        "videoId": video_id,
        "title": item.get("title", ""),
        "author": item.get("uploaderName") or item.get("uploader", ""),
        "authorId": (item.get("uploaderUrl") or "").rstrip("/").split("/")[-1],
        "viewCount": int(item.get("views") or item.get("viewCount", 0) or 0),
        "lengthSeconds": int(item.get("duration") or item.get("lengthSeconds", 0) or 0),
        "publishedText": item.get("uploadedDate") or item.get("publishedText", ""),
        "videoThumbnails": thumbnails,
        "url": youtube_url,
    }


def _fetch_piped(path: str, params: dict | None = None) -> list | None:
    """Fetch from Piped API. Returns list of items or None on failure."""
    base = PIPED_API.rstrip("/")
    url = f"{base}{path}"
    try:
        with httpx.Client(timeout=20.0) as client:
            resp = client.get(url, params=params or {})
            resp.raise_for_status()
            return resp.json()
    except Exception as e:
        logger.debug("Piped fetch failed: %s", e)
        return None


def _piped_trending() -> list[dict]:
    """Get trending from Piped."""
    data = _fetch_piped("/trending", {"region": "US"})
    if not isinstance(data, list):
        return []
    return [x for x in data if isinstance(x, dict) and x.get("title")]


def _piped_search(q: str, page_token: str | None = None) -> tuple[list[dict], str | None]:
    """Search Piped. May return 502 on some instances."""
    params = {"q": q, "filter": "videos"}
    if page_token:
        params["nextpage"] = page_token
    data = _fetch_piped("/search", params)
    
    if isinstance(data, dict):
        items = data.get("items", [])
        nextpage = data.get("nextpage")
    elif isinstance(data, list):
        items = data
        nextpage = None
    else:
        return [], None
        
    videos = [x for x in items if isinstance(x, dict) and x.get("type") != "channel" and (x.get("title") or x.get("url"))]
    return videos, nextpage


def _youtube_api_search(q: str, max_results: int = 30, page_token: str | None = None) -> tuple[list[dict], str | None]:
    """Search via YouTube Data API v3. Requires YOUTUBE_API_KEY."""
    if not YOUTUBE_API_KEY:
        return [], None
    url = "https://www.googleapis.com/youtube/v3/search"
    params = {"part": "snippet", "q": q, "type": "video", "maxResults": min(max_results, 50), "key": YOUTUBE_API_KEY}
    if page_token:
        params["pageToken"] = page_token
    try:
        with httpx.Client(timeout=15.0) as client:
            resp = client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()
    except Exception as e:
        logger.warning("YouTube API search failed: %s", e)
        return [], None

    next_page_token = data.get("nextPageToken")
    items = data.get("items", [])
    out = []
    for it in items:
        vid = it.get("id", {}).get("videoId")
        snip = it.get("snippet", {})
        if vid and snip:
            out.append({
                "videoId": vid,
                "title": snip.get("title", ""),
                "author": snip.get("channelTitle", ""),
                "authorId": snip.get("channelId", ""),
                "viewCount": 0,
                "lengthSeconds": 0,
                "publishedText": snip.get("publishedAt", ""),
                "videoThumbnails": [{"url": snip.get("thumbnails", {}).get("medium", {}).get("url", ""), "quality": "medium", "width": 320, "height": 180}],
                "url": f"https://www.youtube.com/watch?v={vid}",
            })
    return out, next_page_token


def search_study_only(q: str, max_results: int = 30, page_token: str | None = None) -> tuple[list[dict], bool, str | None]:
    """Search and return only study-classified videos."""
    if not _is_study(q):
        return [], True, None
    raw = []
    next_token = None
    from_youtube_api = False
    if YOUTUBE_API_KEY:
        raw, next_token = _youtube_api_search(q, max_results, page_token)
        from_youtube_api = bool(raw)
    if not raw:
        piped_raw, next_token = _piped_search(q, page_token)
        raw = piped_raw

    study = []
    for v in raw:
        title = v.get("title", "")
        if title and _is_study(title):
            item = v if from_youtube_api else _piped_to_study_item(v)
            study.append(item)
            if len(study) >= max_results:
                break

    blocked = len(raw) > 0 and len(study) == 0
    return study, blocked, next_token


# Curated fallback when API returns nothing (e.g. Piped down, no API key)
_CURATED_VIDEOS = [
    {"videoId": "rfscVS0vtbw", "title": "Learn Python - Full Course for Beginners", "author": "freeCodeCamp"},
    {"videoId": "HXV3zeQKqGY", "title": "SQL Tutorial - Full Database Course", "author": "freeCodeCamp"},
    {"videoId": "8jLOx1hD3_o", "title": "C++ Programming Course", "author": "freeCodeCamp"},
    {"videoId": "RGOj5yH7evk", "title": "HTML Full Course", "author": "freeCodeCamp"},
    {"videoId": "jlrxpPbJVJA", "title": "JavaScript Programming Tutorial", "author": "freeCodeCamp"},
]


def _curated_to_item(v: dict) -> dict:
    return {
        **v,
        "authorId": "",
        "viewCount": 0,
        "lengthSeconds": 0,
        "publishedText": "",
        "videoThumbnails": [{"url": f"https://img.youtube.com/vi/{v['videoId']}/mqdefault.jpg", "quality": "medium", "width": 320, "height": 180}],
        "url": f"https://www.youtube.com/watch?v={v['videoId']}",
    }


def get_study_trending(max_results: int = 24, page_token: str | None = None) -> tuple[list[dict], bool, str | None]:
    """Get study-only videos for homepage. Uses Piped trending + education search + curated fallback."""
    if page_token:
        # Piped trending doesn't natively paginate easily, so we fallback to a search for study content
        return search_study_only("programming tutorial", max_results=max_results, page_token=page_token)

    raw = _piped_trending()
    study = []
    for v in raw:
        title = v.get("title", "")
        if title and _is_study(title):
            study.append(_piped_to_study_item(v))
            if len(study) >= max_results:
                break

    # Fallback to education search
    for fallback_q in ["programming tutorial", "python tutorial", "math lecture", "learn programming"]:
        if len(study) >= max_results:
            break
        more, _, _ = search_study_only(fallback_q, max_results=max_results - len(study))
        seen = {x["videoId"] for x in study}
        for m in more:
            if m["videoId"] not in seen:
                study.append(m)
                seen.add(m["videoId"])
            if len(study) >= max_results:
                break

    # Last resort: curated education videos when everything else fails
    if not study:
        study = [_curated_to_item(v) for v in _CURATED_VIDEOS[:max_results]]

    return study, False, None
