import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from . import models
from .config import CORS_ALLOWED_ORIGINS, DATASET_DIR
from .database import Base, engine
from .routes import auth, dictionary, detection, users


def create_app() -> FastAPI:
    app = FastAPI(title="SignMate API", version="0.1.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=CORS_ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    Base.metadata.create_all(bind=engine)

    app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
    app.include_router(users.router, prefix="/api/users", tags=["users"])
    app.include_router(dictionary.router, prefix="/api/dictionary", tags=["dictionary"])
    app.include_router(detection.router, prefix="/api/detection", tags=["detection"])

    try:
        os.makedirs(DATASET_DIR, exist_ok=True)
    except Exception:
        pass
    app.mount("/dataset", StaticFiles(directory=str(DATASET_DIR)), name="dataset")

    return app


app = create_app()
