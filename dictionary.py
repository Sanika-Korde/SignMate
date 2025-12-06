from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas
from ..config import DATASET_DIR
from .auth import get_current_user


router = APIRouter()


@router.get("/search", response_model=schemas.DictionarySearchResponse)
def search_dictionary(
    q: str = "",
    category: str | None = None,
    kind: str | None = None,  # "image" | "video"
    current_user: models.User = Depends(get_current_user),
):
    term = q.strip().lower()
    results: list[schemas.DictionaryItem] = []

    if not DATASET_DIR.exists():
        return schemas.DictionarySearchResponse(results=[])

    # Support structure:
    # videos under dataset/videos/<A..Z> and images under dataset/images
    videos_root = DATASET_DIR / "videos"
    images_root = DATASET_DIR / "images"

    def add_video_results():
        if not videos_root.exists():
            # Backward compatibility: old structure A..Z at dataset root
            roots = [p for p in DATASET_DIR.iterdir() if p.is_dir()]
        else:
            roots = [p for p in videos_root.iterdir() if p.is_dir()]

        for folder in roots:
            cat = folder.name
            if category and cat.lower() != category.lower():
                continue
            for video in folder.glob("**/*"):
                if not video.is_file():
                    continue
                if video.suffix.lower() not in {".mp4", ".mov", ".avi", ".webm", ".mkv"}:
                    continue
                word = video.stem
                if term and term not in word.lower():
                    continue
                results.append(
                    schemas.DictionaryItem(
                        word=word,
                        category=cat,
                        file_path=str(video.relative_to(DATASET_DIR)),
                        kind="video",
                    )
                )

    def add_image_results():
        if not images_root.exists():
            return
        for image in images_root.glob("**/*"):
            if not image.is_file():
                continue
            if image.suffix.lower() not in {".png", ".jpg", ".jpeg", ".gif", ".webp"}:
                continue
            word = image.stem
            if term and term not in word.lower():
                continue
            results.append(
                schemas.DictionaryItem(
                    word=word,
                    category=None,
                    file_path=str(image.relative_to(DATASET_DIR)),
                    kind="image",
                )
            )

    if not kind or kind.lower() == "video":
        add_video_results()
    if not kind or kind.lower() == "image":
        add_image_results()

    return schemas.DictionarySearchResponse(results=results[:100])


