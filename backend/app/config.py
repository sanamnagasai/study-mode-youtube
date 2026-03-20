import os

BACKEND_HOST = os.getenv("BACKEND_HOST", "0.0.0.0")
BACKEND_PORT = int(os.getenv("BACKEND_PORT", "8000"))
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./study.db")
MODEL_DIR = os.getenv(
    "MODEL_DIR",
    os.path.join(os.path.dirname(__file__), "..", "..", "data", "models", "distilbert_model"),
)
# Piped API (works without auth)
PIPED_API = os.getenv("PIPED_API", "https://pipedapi.kavin.rocks")
# Optional: YouTube Data API key for reliable search (get from Google Cloud Console)
YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY", "").strip() or None

