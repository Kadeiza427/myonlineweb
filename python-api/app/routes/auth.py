from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from app.database import get_db
from app.models.models import User, Activity, ResetRequest
from app.schemas.schemas import UserSignup, UserLogin, ChangePassword, ActivityCreate, ResetRequestCreate

router = APIRouter()
pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")

def validate_password(password: str) -> str:
    value = password or ""
    if len(value) < 8:
        return "Password must be at least 8 characters."
    if not any(ch.islower() for ch in value):
        return "Password must include at least one lowercase letter."
    if not any(ch.isupper() for ch in value):
        return "Password must include at least one uppercase letter."
    if not any(ch.isdigit() for ch in value):
        return "Password must include at least one number."
    if value.isalnum():
        return "Password must include at least one special character."
    return ""

@router.post("/signup")
async def signup(body: UserSignup, db: Session = Depends(get_db)):
    password_error = validate_password(body.password)
    if password_error:
        raise HTTPException(400, password_error)
    exists = db.query(User).filter((User.email == body.email.lower()) | (User.phone == body.phone)).first()
    if exists:
        field = "email" if exists.email == body.email.lower() else "phone number"
        raise HTTPException(409, f"An account with this {field} already exists.")
    first = (body.first_name or "").strip()
    last = (body.last_name or "").strip()
    full_name = f"{first} {last}".strip() if first and last else (body.name or "").strip()
    if not full_name:
        raise HTTPException(400, "First name and last name are required.")
    user = User(name=full_name, email=body.email.lower(), phone=body.phone, password=pwd.hash(body.password))
    db.add(user); db.commit(); db.refresh(user)
    return {"ok": True, "user": {"name": user.name, "email": user.email, "phone": user.phone}}

@router.post("/login")
async def login(body: UserLogin, db: Session = Depends(get_db)):
    inp = body.input.lower().strip()
    user = db.query(User).filter((User.email == inp) | (User.phone == body.input)).first()
    if not user:
        raise HTTPException(404, "No account found. Please sign in first.")
    if not pwd.verify(body.password, user.password):
        raise HTTPException(401, "Incorrect password.")
    return {"ok": True, "user": {"name": user.name, "email": user.email, "phone": user.phone}}

@router.post("/user/change-password")
async def change_password(body: ChangePassword, db: Session = Depends(get_db)):
    password_error = validate_password(body.new_password)
    if password_error:
        raise HTTPException(400, password_error)
    user = db.query(User).filter(User.email == body.email.lower()).first()
    if not user:
        raise HTTPException(404, "Account not found.")
    if not pwd.verify(body.current_password, user.password):
        raise HTTPException(401, "Current password is incorrect.")
    user.password = pwd.hash(body.new_password)
    db.commit()
    return {"ok": True}

@router.post("/login-activity")
async def log_activity(body: ActivityCreate, db: Session = Depends(get_db)):
    db.add(Activity(name=body.name or body.email, email=body.email, action=body.action, detail=body.detail))
    db.commit()
    return {"ok": True}

@router.post("/reset-request")
async def reset_request(body: ResetRequestCreate, db: Session = Depends(get_db)):
    existing = db.query(ResetRequest).filter(ResetRequest.email == body.email.lower(), ResetRequest.status == "pending").first()
    if existing:
        return {"ok": True, "message": "Request already pending."}
    db.add(ResetRequest(email=body.email.lower(), name=body.name or body.email))
    db.commit()
    return {"ok": True}
