## Study Mode Desktop

Electron-based desktop app with a React + Tailwind dashboard, a local HTTP/HTTPS proxy that blocks YouTube system‑wide while Study Mode is enabled, and a FastAPI backend with a DistilBERT classifier that decides whether a video is study‑related or entertainment.

### Structure

- **desktop**: Electron app with React + Tailwind UI and an integrated local proxy controller.
- **backend**: FastAPI app with SQLite/PostgreSQL, ML inference, and training utilities.
- **proxy-standalone**: Optional standalone Node proxy for testing.
- **data**: Dataset (`youtube_titles_20k.csv`) and fine‑tuned model directory.
- **scripts**: Convenience scripts for running desktop and backend in development.

### Prerequisites

- Node.js 18+
- Python 3.10+
- (Optional) PostgreSQL if you use it instead of SQLite

### Quick Start

1. **Backend**

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

2. **Desktop (Electron + React)**

```bash
cd desktop
npm install
npm run dev
```

3. **Proxy configuration**

On Windows, set the system HTTP/HTTPS proxy to `127.0.0.1:8888` (matching the port in `proxyServer.ts`) so that browsers route traffic through the local proxy while Study Mode is enabled.

### Training the ML Model

Place your labeled dataset at `data/youtube_titles_20k.csv` with columns like:

- `title`: video title
- `description` (optional)
- `label`: `"study"` or `"entertainment"`

Then run:

```bash
cd backend/app/ml
python train.py
```

The fine‑tuned model will be saved to `data/models/distilbert-study`. The FastAPI app loads from that directory for inference.

