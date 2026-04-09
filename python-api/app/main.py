from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.models import models  # ensure all models are registered
from app.routes import auth, products, orders, messages, returns, admin
from app.config import settings
from passlib.context import CryptContext
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models.models import Admin, AdminRole, AdminStatus

app = FastAPI(title="G69 Kenya API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create all tables
Base.metadata.create_all(bind=engine)

# Mount routes
app.include_router(auth.router,     prefix="/api")
app.include_router(products.router, prefix="/api/products")
app.include_router(orders.router,   prefix="/api/order")
app.include_router(messages.router, prefix="/api/message")
app.include_router(returns.router,  prefix="/api/return-request")
app.include_router(admin.router,    prefix="/api/admin")

@app.on_event("startup")
async def seed_admins():
    db: Session = SessionLocal()
    pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
    hashed = pwd.hash(settings.admin_default_pass)
    defaults = [
        {"username": "superadmin", "role": AdminRole.superadmin},
        {"username": "admin",      "role": AdminRole.admin},
    ]
    for d in defaults:
        if not db.query(Admin).filter(Admin.username == d["username"]).first():
            db.add(Admin(username=d["username"], password=hashed,
                         role=d["role"], status=AdminStatus.approved, email="", phone=""))
    db.commit()
    db.close()

@app.get("/health")
async def health():
    return {"status": "ok", "service": "G69 Kenya API"}
