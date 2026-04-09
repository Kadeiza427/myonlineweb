from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import Message
from app.schemas.schemas import MessageCreate

router = APIRouter()

@router.post("/")
async def send_message(body: MessageCreate, db: Session = Depends(get_db)):
    db.add(Message(name=body.name or body.email, email=body.email.lower(), text=body.text))
    db.commit()
    return {"ok": True}

@router.get("/my")
async def my_messages(email: str = Query(...), db: Session = Depends(get_db)):
    msgs = db.query(Message).filter(Message.email == email.lower()).order_by(Message.created_at.desc()).all()
    return [{"id": m.id, "name": m.name, "email": m.email, "text": m.text,
             "reply": m.reply, "isSystem": m.is_system, "createdAt": m.created_at.isoformat()} for m in msgs]
