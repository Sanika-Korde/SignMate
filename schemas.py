from datetime import datetime
from typing import Optional, List, Literal
from pydantic import BaseModel, EmailStr, Field


class UserBase(BaseModel):
    name: str
    mobile: str
    email: EmailStr


class UserCreate(UserBase):
    password: str = Field(min_length=8)


class UserUpdate(BaseModel):
    name: Optional[str] = None
    mobile: Optional[str] = None


class UserOut(UserBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8)


class DictionaryItem(BaseModel):
    word: str
    category: Optional[str] = None
    file_path: str
    kind: Optional[str] = None  # "image" | "video"


class DictionarySearchResponse(BaseModel):
    results: List[DictionaryItem]


class DetectionPreprocessing(BaseModel):
    preview_image_base64: Optional[str] = None


class DetectionResponse(BaseModel):
    status: Literal["ok", "low-confidence", "no-sign"]
    prediction: Optional[str] = None
    confidence: Optional[float] = None
    detail: Optional[str] = None
    preprocessing: Optional[DetectionPreprocessing] = None


class CameraDetectionRequest(BaseModel):
    image_base64: str
    capture_device: Optional[str] = None
    captured_at: Optional[datetime] = None


