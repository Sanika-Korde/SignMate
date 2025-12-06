"""Utilities for loading the static sign dataset and performing predictions."""

from __future__ import annotations

import base64
import io
import math
import threading
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional

import numpy as np
from PIL import Image, UnidentifiedImageError
try:  # Pillow >= 9
    RESAMPLE_FILTER = Image.Resampling.LANCZOS
except AttributeError:  # Pillow < 9
    RESAMPLE_FILTER = Image.LANCZOS

from ..config import DATASET_DIR


SUPPORTED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}


class DatasetNotReadyError(RuntimeError):
    """Raised when the detector cannot load or use the dataset."""


@dataclass(frozen=True)
class DetectionResult:
    status: str
    prediction: Optional[str]
    confidence: Optional[float]
    preprocessing: Optional[Dict[str, str]] = None


class SignDetector:
    """Simple nearest-neighbour sign detector for static image inputs."""

    def __init__(
        self,
        dataset_dirs: Optional[List[Path]] = None,
        image_size: tuple[int, int] = (128, 128),
        confidence_threshold: float = 0.65,
        no_sign_threshold: float = 0.2,
    ) -> None:
        # If not provided, include all three categories by default.
        if dataset_dirs is None:
            dataset_dirs = [
                DATASET_DIR / "Images" / "Words",
                DATASET_DIR / "Images" / "Alphabets",
                DATASET_DIR / "Images" / "Numbers",
            ]

        self.dataset_dirs = dataset_dirs
        self.image_size = image_size
        self.confidence_threshold = confidence_threshold
        self.no_sign_threshold = no_sign_threshold

        self._lock = threading.Lock()
        self._trained = False
        self._dataset_matrix: Optional[np.ndarray] = None
        self._labels: List[str] = []
        self._max_distance = math.sqrt(image_size[0] * image_size[1])

        # Attempt to load dataset immediately so the application fails fast if missing.
        self._load_dataset()

    # ------------------------------------------------------------------
    def _load_dataset(self) -> None:
        vectors: List[np.ndarray] = []
        labels: List[str] = []

        existing_dirs = [d for d in self.dataset_dirs if d.exists()]
        if not existing_dirs:
            self._trained = False
            raise DatasetNotReadyError(
                "Dataset directories were not found: "
                + ", ".join(str(d) for d in self.dataset_dirs)
            )

        for dataset_dir in existing_dirs:
            for image_path in sorted(dataset_dir.iterdir()):
                if not image_path.is_file():
                    continue
                if image_path.suffix.lower() not in SUPPORTED_IMAGE_EXTENSIONS:
                    continue

                try:
                    with Image.open(image_path) as img:
                        vector, _ = self._prepare_image(img)
                        vectors.append(vector)
                        labels.append(self._normalise_label(image_path.stem))
                except (UnidentifiedImageError, OSError):
                    # Ignore files we cannot decode.
                    continue

        if not vectors:
            self._trained = False
            raise DatasetNotReadyError(
                "No usable images were found in: "
                + ", ".join(str(d) for d in existing_dirs)
            )

        with self._lock:
            self._dataset_matrix = np.stack(vectors)
            self._labels = labels
            self._trained = True

    # ------------------------------------------------------------------
    def reload(self) -> None:
        """Reload the dataset from disk."""

        self._load_dataset()

    # ------------------------------------------------------------------
    def _ensure_ready(self) -> None:
        if not self._trained or self._dataset_matrix is None:
            raise DatasetNotReadyError("Sign detector is not initialised.")

    # ------------------------------------------------------------------
    def predict_from_base64(self, image_base64: str) -> DetectionResult:
        if not image_base64:
            raise ValueError("Image payload was empty.")

        # Handle potential data URL prefixes.
        if "," in image_base64:
            image_base64 = image_base64.split(",", 1)[1]

        try:
            decoded = base64.b64decode(image_base64, validate=True)
        except (base64.binascii.Error, ValueError) as exc:  # type: ignore[attr-defined]
            raise ValueError("Provided image data is not valid base64.") from exc

        return self.predict_from_bytes(decoded)

    # ------------------------------------------------------------------
    def predict_from_bytes(self, image_bytes: bytes) -> DetectionResult:
        if not image_bytes:
            raise ValueError("Uploaded image was empty.")

        self._ensure_ready()

        try:
            with Image.open(io.BytesIO(image_bytes)) as img:
                vector, preview_base64 = self._prepare_image(img)
        except (UnidentifiedImageError, OSError) as exc:
            raise ValueError("Unable to decode the provided image.") from exc

        assert self._dataset_matrix is not None  # For type-checkers.

        distances = np.linalg.norm(self._dataset_matrix - vector, axis=1)
        best_idx = int(np.argmin(distances))
        best_distance = float(distances[best_idx])

        confidence = max(0.0, 1.0 - (best_distance / self._max_distance))
        label = self._labels[best_idx]

        if confidence < self.no_sign_threshold:
            status = "no-sign"
            prediction = None
        elif confidence >= self.confidence_threshold:
            status = "ok"
            prediction = label
        else:
            status = "low-confidence"
            prediction = label

        return DetectionResult(
            status=status,
            prediction=prediction,
            confidence=confidence,
            preprocessing={"preview_image_base64": preview_base64},
        )

    # ------------------------------------------------------------------
    def _prepare_image(self, image: Image.Image) -> tuple[np.ndarray, str]:
        image = image.convert("L")  # Grayscale
        image = image.resize(self.image_size, RESAMPLE_FILTER)

        array = np.asarray(image, dtype=np.float32) / 255.0
        vector = array.flatten()

        # Create a small preview of the preprocessed image for the UI.
        preview_buffer = io.BytesIO()
        Image.fromarray((array * 255).astype(np.uint8), mode="L").save(
            preview_buffer, format="PNG"
        )
        preview_base64 = base64.b64encode(preview_buffer.getvalue()).decode("ascii")

        return vector, preview_base64

    # ------------------------------------------------------------------
    @staticmethod
    def _normalise_label(name: str) -> str:
        cleaned = name.strip()
        if " " in cleaned:
            cleaned = cleaned.split(" ", 1)[0]
        if "_" in cleaned:
            cleaned = cleaned.split("_", 1)[0]
        return cleaned.upper()


# Singleton detector instance used by the application.
sign_detector = SignDetector()


