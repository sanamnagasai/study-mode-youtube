from pydantic import BaseModel


class StudyModeStatus(BaseModel):
    enabled: bool


class StudyModeToggle(BaseModel):
    enabled: bool


class UnlockRequest(BaseModel):
    code: str


class UnlockResponse(BaseModel):
    unlocked: bool


class VideoCheckRequest(BaseModel):
    url: str
    title: str | None = None  # optional; backend fetches from YouTube if omitted


class VideoCheckResponse(BaseModel):
    decision: str
    reason: str | None = None


class StudyVideo(BaseModel):
    videoId: str
    title: str
    author: str
    authorId: str
    viewCount: int
    lengthSeconds: int
    publishedText: str
    videoThumbnails: list[dict]
    url: str  # https://www.youtube.com/watch?v=videoId


class StudyVideoListResponse(BaseModel):
    videos: list[StudyVideo]
    blocked: bool = False  # True when search returned only entertainment (all filtered out)
    nextPageToken: str | None = None

