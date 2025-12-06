from datetime import datetime, timedelta
import secrets
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas
from ..utils.security import hash_password, verify_password, create_access_token
from ..config import SECRET_KEY, ALGORITHM


router = APIRouter()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token")


def get_current_user(db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)) -> models.User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: Optional[str] = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        raise credentials_exception
    return user


@router.post("/register", response_model=schemas.UserOut)
def register(user_in: schemas.UserCreate, db: Session = Depends(get_db)):
    if len(user_in.password) < 8 or not any(c for c in user_in.password if not c.isalnum()):
        raise HTTPException(status_code=400, detail="Password must be 8+ chars incl. a special char")

    exists = db.query(models.User).filter(
        (models.User.email == user_in.email) | (models.User.mobile == user_in.mobile)
    ).first()
    if exists:
        raise HTTPException(status_code=400, detail="Email or mobile already registered")

    user = models.User(
        name=user_in.name,
        mobile=user_in.mobile,
        email=user_in.email,
        password_hash=hash_password(user_in.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/token", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    token = create_access_token(subject=user.email)
    return schemas.Token(access_token=token)


@router.get("/me", response_model=schemas.UserOut)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user


@router.post("/forgot-password")
def forgot_password(req: schemas.ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == req.email).first()
    if not user:
        # Do not reveal user existence
        return {"message": "If the email exists, a reset link has been sent"}

    token_value = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(hours=1)
    token = models.PasswordResetToken(user_id=user.id, token=token_value, expires_at=expires_at)
    db.add(token)
    db.commit()
    # For localhost demo, we return token directly
    return {"reset_token": token_value, "expires_at": expires_at.isoformat()}


@router.post("/reset-password")
def reset_password(req: schemas.ResetPasswordRequest, db: Session = Depends(get_db)):
    if len(req.new_password) < 8 or not any(c for c in req.new_password if not c.isalnum()):
        raise HTTPException(status_code=400, detail="Password must be 8+ chars incl. a special char")

    token = db.query(models.PasswordResetToken).filter(
        models.PasswordResetToken.token == req.token,
        models.PasswordResetToken.used == False,
    ).first()
    if not token or token.expires_at < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Invalid or expired token")

    user = db.query(models.User).filter(models.User.id == token.user_id).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid token")

    user.password_hash = hash_password(req.new_password)
    token.used = True
    db.commit()
    return {"message": "Password reset successful"}


