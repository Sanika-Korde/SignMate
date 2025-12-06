# SignMate - Indian Sign Language Learning Platform for Communication Impaired


An end‑to‑end web app for sign recognition and a searchable dictionary of example clips.

## What’s inside

- Frontend: React + Vite, Material UI, Framer Motion
- Backend: FastAPI, SQLAlchemy (SQLite), JWT auth, WebSockets

## Project structure

```
backend/
  app/
    main.py, models.py, schemas.py, routes/, services/, utils/
  requirements.txt
frontend/
  Vite React app (src/, pages/, api/, vision/)
dataset/
  Alphabets/, Numbers/, Words/, Sentences/ (sample videos live here)
signmate.db (SQLite DB auto-created on first run at project root)
```

## Prerequisites

- Python 3.10+ (Windows, macOS, or Linux)
- Node.js 18+ and npm 9+
- A modern browser with webcam access (for Recognition)

## Quick start

1. Clone the folder anywhere, then open a terminal in the project root (where this README is).

2. Start the backend (FastAPI):

- Git Bash (Windows) or macOS/Linux:

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate  # on Windows Git Bash
# or: source .venv/bin/activate # on macOS/Linux
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- PowerShell (Windows):

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend will run at http://127.0.0.1:8000 (interactive API docs at http://127.0.0.1:8000/docs).

3. Start the frontend (Vite):

```bash
cd frontend
npm install
npm run dev
```

Frontend will run at http://localhost:5173 and is already configured to proxy `\u200b/api` and `\u200b/dataset` to the backend at http://127.0.0.1:8000.

## Using the app

1. Register, then log in (auth tokens are stored in browser localStorage).
2. Dictionary: search and play videos from the `dataset/` folder (served by backend at `/dataset`).
3. Recognition: click “Start Webcam” to begin streaming landmarks to the backend via WebSocket. A demo recognizer returns randomized labels and confidence to illustrate the flow.

## Dataset

- Place videos under `dataset/<CATEGORY>/...` (e.g., `dataset/Alphabets/A.mp4`, `dataset/Numbers/1.mp4`).
- The backend exposes the dataset statically at `/dataset`. The dictionary API looks for:
  - `dataset/videos/<...>` and `dataset/images/<...>` if present, otherwise
  - any subfolders directly under `dataset/` (backward compatible with the included structure).

## Configuration (optional)

The backend reads these environment variables if set:

- `DATABASE_URL` (default: SQLite at `sqlite:///<project_root>/signmate.db`)
- `SECRET_KEY` (JWT signing; development default is used if unset)
- `JWT_ALGORITHM` (default: `HS256`)
- `ACCESS_TOKEN_EXPIRE_MINUTES` (default: `60`)
- `FRONTEND_ORIGIN` (CORS; default: `http://localhost:5173`)
- `DATASET_DIR` (default: `<project_root>/dataset`)

Examples:

- Git Bash / macOS / Linux

```bash
export FRONTEND_ORIGIN=http://localhost:5173
export DATASET_DIR="$PWD/dataset"
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- PowerShell (Windows)

```powershell
$env:FRONTEND_ORIGIN = "http://localhost:5173"
$env:DATASET_DIR = "$PWD/dataset"
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

## URLs

- Frontend (Vite dev): `http://localhost:5173`
- Backend API: `http://127.0.0.1:8000`
- API Docs (Swagger): `http://127.0.0.1:8000/docs`
- Dataset files (static): `http://127.0.0.1:8000/dataset/...`

## Troubleshooting

- Ports in use: change Vite port in `frontend/vite.config.js` or backend port via `--port`.
- CORS errors: set `FRONTEND_ORIGIN` to your actual frontend URL.
- Empty dictionary results: check that files exist under `dataset/` and use supported formats (`.mp4`, `.mov`, `.avi`, `.webm`, `.mkv` for video; common image formats if using images).
- Webcam not working: allow camera permissions in the browser and ensure only one tab is using it.
- Database location: `signmate.db` is created at the project root; delete it to reset the DB.

## Notes

- This build ships a demo recognizer to keep setup simple. You can swap in a real model under `backend/app/services/recognition.py` when ready.
