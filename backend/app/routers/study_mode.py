from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas
from ..db import get_db


router = APIRouter(prefix="/study", tags=["study"])


@router.get("/status", response_model=schemas.StudyModeStatus)
def get_status(db: Session = Depends(get_db)) -> schemas.StudyModeStatus:
  settings = db.query(models.AppSettings).first()
  if not settings:
    settings = models.AppSettings(study_mode_enabled=False)
    db.add(settings)
    db.commit()
    db.refresh(settings)
  return schemas.StudyModeStatus(enabled=settings.study_mode_enabled)


@router.post("/mode", response_model=schemas.StudyModeStatus)
def set_mode(
  payload: schemas.StudyModeToggle,
  db: Session = Depends(get_db),
) -> schemas.StudyModeStatus:
  settings = db.query(models.AppSettings).first()
  if not settings:
    settings = models.AppSettings()
    db.add(settings)
  settings.study_mode_enabled = payload.enabled
  db.commit()
  return schemas.StudyModeStatus(enabled=settings.study_mode_enabled)


@router.post("/unlock", response_model=schemas.UnlockResponse)
def unlock(
  payload: schemas.UnlockRequest,
  db: Session = Depends(get_db),
) -> schemas.UnlockResponse:
  code = (
    db.query(models.UnlockCode)
    .filter(models.UnlockCode.code == payload.code, models.UnlockCode.used.is_(False))
    .first()
  )
  if not code:
    return schemas.UnlockResponse(unlocked=False)

  code.used = True
  settings = db.query(models.AppSettings).first()
  if settings:
    settings.study_mode_enabled = False
  db.commit()
  return schemas.UnlockResponse(unlocked=True)

