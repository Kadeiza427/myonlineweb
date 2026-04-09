from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import ReturnRequest
from app.schemas.schemas import ReturnCreate

router = APIRouter()

@router.post("/")
async def submit_return(body: ReturnCreate, db: Session = Depends(get_db)):
    db.add(ReturnRequest(
        email=body.email.lower(), name=body.name or body.email,
        product=body.product, reason=body.reason, custom_reason=body.custom_reason or ""
    ))
    db.commit()
    return {"ok": True}
