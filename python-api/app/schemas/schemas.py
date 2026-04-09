from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, EmailStr

# ── User ──
class UserSignup(BaseModel):
    first_name: Optional[str] = ""
    last_name: Optional[str] = ""
    name: Optional[str] = ""
    email: EmailStr
    phone: str
    password: str

class UserLogin(BaseModel):
    input: str
    password: str

class UserOut(BaseModel):
    name: str
    email: str
    phone: str

class ChangePassword(BaseModel):
    email: EmailStr
    current_password: str
    new_password: str

# ── Admin ──
class AdminLogin(BaseModel):
    username: str
    password: str

class AdminSignup(BaseModel):
    username: str
    password: str
    email: EmailStr
    phone: str

class AdminAction(BaseModel):
    username: str
    target: str
    action: str  # approve | reject | remove

# ── Product ──
class ProductCreate(BaseModel):
    name: str
    price: float
    category: str
    images: Optional[List[str]] = []
    functions: Optional[str] = ""
    warranty: Optional[str] = ""
    username: str

class ProductEdit(BaseModel):
    name: str
    fields: dict
    username: str

class ProductDelete(BaseModel):
    name: str
    username: str

class PriceUpdate(BaseModel):
    name: str
    new_price: float
    username: str

class AvailabilityUpdate(BaseModel):
    name: str
    available: bool
    username: str

class ProductOut(BaseModel):
    id: Optional[int] = None
    name: str
    price: float
    original_price: Optional[float] = None
    image: Optional[str] = ""
    images: Optional[List[str]] = []
    category: str
    functions: Optional[str] = ""
    warranty: Optional[str] = ""
    available: bool = True

    class Config:
        from_attributes = True

# ── Order ──
class OrderItem(BaseModel):
    name: str
    qty: int
    price: float

class OrderCreate(BaseModel):
    user: dict
    items: List[OrderItem]
    total: float
    pickup: str
    payment: str

class OrderUpdate(BaseModel):
    id: int
    status: Optional[str] = None
    delivery_date: Optional[str] = None
    admin_note: Optional[str] = None
    username: str

class OrderCancel(BaseModel):
    order_id: int
    email: str

class CancelDecline(BaseModel):
    order_id: int
    username: str

class OrderOut(BaseModel):
    id: int
    user: Any
    items: Any
    total: float
    pickup: Optional[str] = ""
    payment: Optional[str] = ""
    status: str
    delivery_date: Optional[str] = ""
    admin_note: Optional[str] = ""
    created_at: datetime

    class Config:
        from_attributes = True

# ── Message ──
class MessageCreate(BaseModel):
    name: Optional[str] = ""
    email: EmailStr
    text: str

class MessageReply(BaseModel):
    id: int
    reply: str
    username: str

class MessageDelete(BaseModel):
    id: int
    username: str

# ── Return ──
class ReturnCreate(BaseModel):
    email: EmailStr
    name: Optional[str] = ""
    product: str
    reason: str
    custom_reason: Optional[str] = ""

class ReturnUpdate(BaseModel):
    id: int
    status: str
    username: str

# ── Activity ──
class ActivityCreate(BaseModel):
    name: Optional[str] = ""
    email: Optional[str] = ""
    action: Optional[str] = "login"
    detail: Optional[str] = ""

# ── Reset ──
class ResetRequestCreate(BaseModel):
    email: EmailStr
    name: Optional[str] = ""

class ResetApprove(BaseModel):
    email: EmailStr
    new_password: str
    username: str
