from urllib.parse import urlparse, parse_qs
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..db import get_db
from ..youtube_search import get_study_trending, search_study_only
from ..ml.model import get_classifier
from ..youtube import get_title_from_url


router = APIRouter(prefix="/videos", tags=["videos"])


@router.post("/check", response_model=schemas.VideoCheckResponse)
def check_video(
    payload: schemas.VideoCheckRequest,
    db: Session = Depends(get_db),
) -> schemas.VideoCheckResponse:
    url = payload.url
    title = payload.title

    # Fetch title from YouTube URL if not provided or same as url
    if not title or title == url:
        fetched = get_title_from_url(url)
        if fetched:
            title = fetched
        else:
            parsed = urlparse(url)
            qs = parse_qs(parsed.query)
            if "search_query" in qs:
                title = qs["search_query"][0]
            else:
                raise HTTPException(
                    status_code=400,
                    detail="Could not fetch video title from URL. Check that the URL is valid and the video exists.",
                )

    classifier = get_classifier()
    decision = classifier.decide(title)
    reason = f"Classified as {'study' if decision == 'allow' else 'entertainment'}: '{title}'"

    log = models.VideoLog(url=url, title=title, decision=decision, reason=reason)
    db.add(log)
    db.commit()

    return schemas.VideoCheckResponse(decision=decision, reason=reason)


@router.get("/search", response_model=schemas.StudyVideoListResponse)
def search_study_videos(q: str = "", max_results: int = 30, pageToken: str | None = None) -> schemas.StudyVideoListResponse:
    """Search YouTube and return only study-classified videos."""
    if not q.strip():
        return schemas.StudyVideoListResponse(videos=[], blocked=False, nextPageToken=None)
    videos, blocked, next_token = search_study_only(q.strip(), max_results=max_results, page_token=pageToken)
    return schemas.StudyVideoListResponse(videos=videos, blocked=blocked, nextPageToken=next_token)


@router.get("/home", response_model=schemas.StudyVideoListResponse)
def get_study_home(max_results: int = 24, pageToken: str | None = None) -> schemas.StudyVideoListResponse:
    """Get trending videos filtered to study-only for homepage."""
    videos, blocked, next_token = get_study_trending(max_results=max_results, page_token=pageToken)
    return schemas.StudyVideoListResponse(videos=videos, blocked=blocked, nextPageToken=next_token)

