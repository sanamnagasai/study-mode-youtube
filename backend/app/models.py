from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy.sql import func

from .db import Base


class AppSettings(Base):
    __tablename__ = "app_settings"

    id = Column(Integer, primary_key=True, index=True)
    study_mode_enabled = Column(Boolean, default=False)


class UnlockCode(Base):
    __tablename__ = "unlock_codes"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True)
    expires_at = Column(DateTime, nullable=True)
    used = Column(Boolean, default=False)


class VideoLog(Base):
    __tablename__ = "video_logs"

    id = Column(Integer, primary_key=True, index=True)
    url = Column(Text)
    title = Column(Text)
    decision = Column(String)  # "allow" | "block"
    reason = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

