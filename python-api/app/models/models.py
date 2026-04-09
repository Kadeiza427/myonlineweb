import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, Enum, JSON
from app.database import Base

class User(Base):
    __tablename__ = "users"
    id         = Column(Integer, primary_key=True, index=True)
    name       = Column(String, nullable=False)
    email      = Column(String, unique=True, nullable=False, index=True)
    phone      = Column(String, unique=True, nullable=False)
    password   = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class AdminRole(str, enum.Enum):
    admin      = "admin"
    superadmin = "superadmin"

class AdminStatus(str, enum.Enum):
    pending  = "pending"
    approved = "approved"
    rejected = "rejected"

class Admin(Base):
    __tablename__ = "admins"
    id         = Column(Integer, primary_key=True, index=True)
    username   = Column(String, unique=True, nullable=False, index=True)
    password   = Column(String, nullable=False)
    role       = Column(Enum(AdminRole), default=AdminRole.admin)
    status     = Column(Enum(AdminStatus), default=AdminStatus.pending)
    email      = Column(String, default="")
    phone      = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

class Product(Base):
    __tablename__ = "products"
    id            = Column(Integer, primary_key=True, index=True)
    name          = Column(String, unique=True, nullable=False, index=True)
    price         = Column(Float, nullable=False)
    original_price= Column(Float, nullable=True)
    image         = Column(String, default="")
    images        = Column(JSON, default=list)
    category      = Column(String, nullable=False)
    functions     = Column(Text, default="")
    warranty      = Column(Text, default="")
    available     = Column(Boolean, default=True)

class OrderStatus(str, enum.Enum):
    pending   = "pending"
    confirmed = "confirmed"
    approved  = "approved"
    delivered = "delivered"
    cancelled = "cancelled"

class Order(Base):
    __tablename__ = "orders"
    id            = Column(Integer, primary_key=True, index=True)
    user          = Column(JSON, nullable=False)   # {name, email, phone}
    items         = Column(JSON, nullable=False)   # [{name, qty, price}]
    total         = Column(Float, nullable=False)
    pickup        = Column(String, default="")
    payment       = Column(String, default="")
    status        = Column(Enum(OrderStatus), default=OrderStatus.pending)
    delivery_date = Column(String, default="")
    admin_note    = Column(String, default="")
    created_at    = Column(DateTime, default=datetime.utcnow)

class Message(Base):
    __tablename__ = "messages"
    id         = Column(Integer, primary_key=True, index=True)
    name       = Column(String, default="")
    email      = Column(String, nullable=False, index=True)
    text       = Column(Text, nullable=False)
    reply      = Column(Text, default="")
    is_system  = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class ReturnStatus(str, enum.Enum):
    pending  = "pending"
    approved = "approved"
    rejected = "rejected"

class ReturnRequest(Base):
    __tablename__ = "return_requests"
    id            = Column(Integer, primary_key=True, index=True)
    email         = Column(String, nullable=False, index=True)
    name          = Column(String, default="")
    product       = Column(String, nullable=False)
    reason        = Column(String, nullable=False)
    custom_reason = Column(Text, default="")
    status        = Column(Enum(ReturnStatus), default=ReturnStatus.pending)
    date          = Column(DateTime, default=datetime.utcnow)

class Activity(Base):
    __tablename__ = "activities"
    id     = Column(Integer, primary_key=True, index=True)
    name   = Column(String, default="")
    email  = Column(String, default="", index=True)
    action = Column(String, default="login")
    detail = Column(String, default="")
    time   = Column(DateTime, default=datetime.utcnow)

class ResetRequest(Base):
    __tablename__ = "reset_requests"
    id           = Column(Integer, primary_key=True, index=True)
    email        = Column(String, nullable=False, index=True)
    name         = Column(String, default="")
    status       = Column(String, default="pending")
    new_password = Column(String, default="")
    date         = Column(DateTime, default=datetime.utcnow)
