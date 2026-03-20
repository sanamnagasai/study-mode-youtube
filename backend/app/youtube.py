"""Fetch YouTube video metadata (title) from URL using oEmbed (no API key)."""

import re
from urllib.parse import urlencode, urlparse

import httpx


def normalize_youtube_url(url_or_path: str) -> str | None:
    """Convert various YouTube URL formats to canonical https://www.youtube.com/watch?v=VIDEO_ID."""
    if not url_or_path or not url_or_path.strip():
        return None

    s = url_or_path.strip()

    # Already full URL
    if s.startswith(("http://", "https://")):
        parsed = urlparse(s)
        host = (parsed.netloc or "").lower()
        path = parsed.path or ""
        query = parsed.query or ""
    else:
        # Treat as path, assume youtube.com
        host = "www.youtube.com"
        path = s if s.startswith("/") else f"/{s}"
        query = ""

    if "youtube.com" in host or "youtu.be" in host:
        # youtu.be/VIDEO_ID
        if "youtu.be" in host:
            vid = path.strip("/").split("/")[0] if path else None
        else:
            # Path or query may contain v=VIDEO_ID
            search_in = f"{path}?{query}" if query else path
            m = re.search(r"[?&]v=([^&]+)", search_in)
            vid = m.group(1) if m else None

        if vid:
            return f"https://www.youtube.com/watch?v={vid}"

    return None


def get_title_from_url(url: str) -> str | None:
    """
    Fetch video title from YouTube URL using oEmbed (no API key required).
    Returns None if fetch fails or URL is invalid.
    """
    canonical = normalize_youtube_url(url)
    if not canonical:
        return None

    oembed_url = f"https://www.youtube.com/oembed?{urlencode({'url': canonical})}"

    try:
        with httpx.Client(timeout=5.0) as client:
            resp = client.get(oembed_url)
            resp.raise_for_status()
            data = resp.json()
            return data.get("title")
    except Exception:
        return None
