from fastapi import APIRouter

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/summary")
def summary():
    # Placeholder: wire to real DB queries for focus time,
    # completed pomodoros, blocked videos, etc.
    return {
        "total_focus_minutes_today": 0,
        "pomodoros_completed_today": 0,
        "blocked_videos_today": 0,
    }

