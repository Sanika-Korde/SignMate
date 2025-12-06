"""API endpoints for sign detection from images."""

from dataclasses import asdict

from fastapi import APIRouter, File, HTTPException, UploadFile

from ..schemas import CameraDetectionRequest, DetectionResponse
from ..services.sign_detection import DatasetNotReadyError, sign_detector


router = APIRouter()


@router.post("/camera", response_model=DetectionResponse)
async def detect_from_camera(payload: CameraDetectionRequest) -> DetectionResponse:
    try:
        result = sign_detector.predict_from_base64(payload.image_base64)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except DatasetNotReadyError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    data = asdict(result)
    if result.status == "no-sign":
        data["detail"] = "No matching sign found in the dataset."
    return DetectionResponse(**data)


@router.post("/upload", response_model=DetectionResponse)
async def detect_from_upload(file: UploadFile = File(...)) -> DetectionResponse:
    try:
        payload = await file.read()
    finally:
        await file.close()

    try:
        result = sign_detector.predict_from_bytes(payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except DatasetNotReadyError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    data = asdict(result)
    if result.status == "no-sign":
        data["detail"] = "No matching sign found in the dataset."
    return DetectionResponse(**data)


