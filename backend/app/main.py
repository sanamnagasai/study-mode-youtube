from pathlib import Path
from dotenv import load_dotenv

# Always load backend/.env (so it works whether you run from backend/ or project root)
_backend_dir = Path(__file__).resolve().parent.parent
load_dotenv(_backend_dir / ".env")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .db import Base, engine
from .routers import analytics, study_mode, videos

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Study Mode Backend")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # allow all
    allow_credentials=True,
    allow_methods=["*"],   # allow all methods (POST, GET, OPTIONS)
    allow_headers=["*"],
)

app.include_router(study_mode.router)
app.include_router(videos.router)
app.include_router(analytics.router)