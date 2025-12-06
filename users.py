from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas
from .auth import get_current_user


router = APIRouter()


@router.get("/profile", response_model=schemas.UserOut)
def get_profile(current_user: models.User = Depends(get_current_user)):
    return current_user


@router.put("/profile", response_model=schemas.UserOut)
def update_profile(update: schemas.UserUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if update.name is not None:
        current_user.name = update.name
    if update.mobile is not None:
        # ensure unique mobile
        exists = db.query(models.User).filter(models.User.mobile == update.mobile, models.User.id != current_user.id).first()
        if exists:
            raise HTTPException(status_code=400, detail="Mobile already in use")
        current_user.mobile = update.mobile
    db.commit()
    db.refresh(current_user)
    return current_user


