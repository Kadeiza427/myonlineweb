from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from app.database import get_db
from app.models.models import (Admin, AdminRole, AdminStatus, User, Product, Order, OrderStatus,
                                Message, ReturnRequest, ReturnStatus, Activity, ResetRequest)
from app.schemas.schemas import (AdminLogin, AdminSignup, AdminAction, ProductCreate, ProductEdit,
                                  ProductDelete, PriceUpdate, AvailabilityUpdate, OrderUpdate,
                                  CancelDecline, MessageReply, MessageDelete, ReturnUpdate, ResetApprove)
from app.services.notify import notify_delivery, notify_cancellation, notify_admin_approval
from app.routes.products import FALLBACK

router = APIRouter()
pwd    = CryptContext(schemes=["bcrypt"], deprecated="auto")
MAX_ADMINS = 5

def _get_admin(username: str, db: Session):
    a = db.query(Admin).filter(Admin.username == username.strip()).first()
    if not a or a.status != AdminStatus.approved:
        raise HTTPException(403, "Approved admin only.")
    return a

def _get_superadmin(username: str, db: Session):
    a = db.query(Admin).filter(Admin.username == username.strip()).first()
    if not a or a.role != AdminRole.superadmin:
        raise HTTPException(403, "Superadmin only.")
    return a

# ── Auth ──
@router.post("/login")
async def admin_login(body: AdminLogin, db: Session = Depends(get_db)):
    a = db.query(Admin).filter(Admin.username == body.username.strip()).first()
    if not a:
        raise HTTPException(404, "Admin account not found.")
    if a.status == AdminStatus.pending:
        raise HTTPException(403, "Account pending approval.")
    if a.status == AdminStatus.rejected:
        raise HTTPException(403, "Account request was rejected.")
    if not pwd.verify(body.password, a.password):
        raise HTTPException(401, "Incorrect password.")
    return {"ok": True, "username": a.username, "role": a.role}

@router.post("/signup")
async def admin_signup(body: AdminSignup, db: Session = Depends(get_db)):
    if len(body.password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters.")
    count = db.query(Admin).filter(Admin.status == AdminStatus.approved).count()
    if count >= MAX_ADMINS:
        raise HTTPException(403, f"Maximum of {MAX_ADMINS} admin accounts reached.")
    if db.query(Admin).filter(Admin.username == body.username.strip()).first():
        raise HTTPException(409, "Username already taken.")
    db.add(Admin(username=body.username, password=pwd.hash(body.password),
                 email=body.email, phone=body.phone, role=AdminRole.admin, status=AdminStatus.pending))
    db.commit()
    return {"ok": True}

# ── Admin management ──
@router.get("/admins")
async def list_admins(username: str, db: Session = Depends(get_db)):
    _get_superadmin(username, db)
    admins = db.query(Admin).all()
    return [{"username": a.username, "role": a.role, "status": a.status,
             "email": a.email, "phone": a.phone, "createdAt": a.created_at.isoformat()} for a in admins]

@router.post("/approve")
async def approve_admin(body: AdminAction, db: Session = Depends(get_db)):
    _get_superadmin(body.username, db)
    t = db.query(Admin).filter(Admin.username == body.target).first()
    if not t:
        raise HTTPException(404, "Admin not found.")
    if body.action == "approve":
        count = db.query(Admin).filter(Admin.status == AdminStatus.approved).count()
        if count >= MAX_ADMINS:
            raise HTTPException(403, f"Maximum of {MAX_ADMINS} admins reached.")
        t.status = AdminStatus.approved; db.commit()
        await notify_admin_approval(t.email, t.phone, t.username, "approve")
    elif body.action == "reject":
        t.status = AdminStatus.rejected; db.commit()
        await notify_admin_approval(t.email, t.phone, t.username, "reject")
    elif body.action == "remove":
        if t.role == AdminRole.superadmin:
            raise HTTPException(403, "Cannot remove superadmin.")
        db.delete(t); db.commit()
    return {"ok": True}

# ── Users ──
@router.get("/users")
async def list_users(username: str, db: Session = Depends(get_db)):
    _get_superadmin(username, db)
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [{"id": u.id, "name": u.name, "email": u.email, "phone": u.phone,
             "createdAt": u.created_at.isoformat()} for u in users]

# ── Products ──
@router.get("/products")
async def admin_products(db: Session = Depends(get_db)):
    db_products = db.query(Product).all()
    db_names    = {p.name for p in db_products}
    result      = [{"id": p.id, "name": p.name, "price": p.price, "original_price": p.original_price,
                    "image": p.image, "images": p.images or [], "category": p.category,
                    "functions": p.functions, "warranty": p.warranty, "available": p.available}
                   for p in db_products]
    result     += [p for p in FALLBACK if p["name"] not in db_names]
    return result

@router.post("/add-product")
async def add_product(body: ProductCreate, db: Session = Depends(get_db)):
    _get_admin(body.username, db)
    if db.query(Product).filter(Product.name == body.name).first():
        raise HTTPException(409, f'Product "{body.name}" already exists.')
    imgs = [i for i in (body.images or []) if i]
    db.add(Product(name=body.name, price=body.price, category=body.category,
                   image=imgs[0] if imgs else "", images=imgs,
                   functions=body.functions, warranty=body.warranty, available=True))
    db.commit()
    return {"ok": True}

@router.post("/edit-product")
async def edit_product(body: ProductEdit, db: Session = Depends(get_db)):
    _get_admin(body.username, db)
    p = db.query(Product).filter(Product.name == body.name).first()
    if p:
        for k, v in body.fields.items():
            setattr(p, k, v)
        db.commit()
        return {"ok": True}
    fb = next((f for f in FALLBACK if f["name"] == body.name), None)
    if fb:
        fb.update(body.fields)
        return {"ok": True}
    raise HTTPException(404, "Product not found.")

@router.delete("/delete-product")
async def delete_product(body: ProductDelete, db: Session = Depends(get_db)):
    _get_superadmin(body.username, db)
    p = db.query(Product).filter(Product.name == body.name).first()
    if p:
        db.delete(p); db.commit()
        return {"ok": True}
    idx = next((i for i, f in enumerate(FALLBACK) if f["name"] == body.name), None)
    if idx is not None:
        FALLBACK.pop(idx)
        return {"ok": True}
    raise HTTPException(404, "Product not found.")

@router.post("/availability")
async def set_availability(body: AvailabilityUpdate, db: Session = Depends(get_db)):
    _get_admin(body.username, db)
    p = db.query(Product).filter(Product.name == body.name).first()
    if p:
        p.available = body.available; db.commit()
    else:
        fb = next((f for f in FALLBACK if f["name"] == body.name), None)
        if fb:
            fb["available"] = body.available
    return {"ok": True}

@router.post("/update-price")
async def update_price(body: PriceUpdate, db: Session = Depends(get_db)):
    _get_superadmin(body.username, db)
    p = db.query(Product).filter(Product.name == body.name).first()
    if p:
        if not p.original_price:
            p.original_price = p.price
        p.price = body.new_price; db.commit()
        return {"ok": True, "originalPrice": p.original_price, "newPrice": p.price}
    fb = next((f for f in FALLBACK if f["name"] == body.name), None)
    if not fb:
        raise HTTPException(404, "Product not found.")
    if not fb.get("original_price"):
        fb["original_price"] = fb["price"]
    fb["price"] = body.new_price
    return {"ok": True, "originalPrice": fb["original_price"], "newPrice": fb["price"]}

# ── Orders ──
@router.get("/orders")
async def admin_orders(username: str, db: Session = Depends(get_db)):
    _get_admin(username, db)
    orders = db.query(Order).order_by(Order.created_at.desc()).all()
    return [{"id": o.id, "user": o.user, "items": o.items, "total": o.total,
             "pickup": o.pickup, "payment": o.payment, "status": o.status,
             "deliveryDate": o.delivery_date, "adminNote": o.admin_note,
             "createdAt": o.created_at.isoformat()} for o in orders]

@router.post("/order-update")
async def update_order(body: OrderUpdate, db: Session = Depends(get_db)):
    a = _get_admin(body.username, db)
    if body.status == "cancelled" and a.role != AdminRole.superadmin:
        raise HTTPException(403, "Only superadmin can cancel orders.")
    o = db.query(Order).filter(Order.id == body.id).first()
    if not o:
        raise HTTPException(404, "Order not found.")
    prev = o.status
    if body.status:
        o.status = body.status
    if body.delivery_date is not None:
        o.delivery_date = body.delivery_date
    if body.admin_note is not None:
        o.admin_note = body.admin_note
    db.commit()
    if body.status == "delivered" and prev != OrderStatus.delivered:
        await notify_delivery(o, db)
    return {"ok": True}

@router.post("/cancel-decline")
async def decline_cancellation(body: CancelDecline, db: Session = Depends(get_db)):
    _get_admin(body.username, db)
    o = db.query(Order).filter(Order.id == body.order_id).first()
    if not o:
        raise HTTPException(404, "Order not found.")
    if o.status != OrderStatus.cancelled:
        raise HTTPException(400, "Order is not in cancelled state.")
    o.status = OrderStatus.pending; db.commit()
    await notify_cancellation(o, "declined", db)
    return {"ok": True}

# ── Messages ──
@router.get("/messages")
async def admin_messages(username: str, db: Session = Depends(get_db)):
    _get_admin(username, db)
    msgs = db.query(Message).order_by(Message.created_at.desc()).all()
    return [{"id": m.id, "name": m.name, "email": m.email, "text": m.text,
             "reply": m.reply, "isSystem": m.is_system, "createdAt": m.created_at.isoformat()} for m in msgs]

@router.post("/message-reply")
async def reply_message(body: MessageReply, db: Session = Depends(get_db)):
    _get_admin(body.username, db)
    m = db.query(Message).filter(Message.id == body.id).first()
    if not m:
        raise HTTPException(404, "Message not found.")
    m.reply = body.reply; db.commit()
    return {"ok": True}

@router.post("/message-delete")
async def delete_message(body: MessageDelete, db: Session = Depends(get_db)):
    _get_superadmin(body.username, db)
    m = db.query(Message).filter(Message.id == body.id).first()
    if not m:
        raise HTTPException(404, "Message not found.")
    db.delete(m); db.commit()
    return {"ok": True}

# ── Returns ──
@router.get("/return-requests")
async def admin_returns(username: str, db: Session = Depends(get_db)):
    _get_admin(username, db)
    reqs = db.query(ReturnRequest).order_by(ReturnRequest.date.desc()).all()
    return [{"id": r.id, "email": r.email, "name": r.name, "product": r.product,
             "reason": r.reason, "customReason": r.custom_reason, "status": r.status,
             "date": r.date.isoformat()} for r in reqs]

@router.post("/return-update")
async def update_return(body: ReturnUpdate, db: Session = Depends(get_db)):
    _get_superadmin(body.username, db)
    r = db.query(ReturnRequest).filter(ReturnRequest.id == body.id).first()
    if not r:
        raise HTTPException(404, "Not found.")
    r.status = body.status; db.commit()
    return {"ok": True}

# ── Password Resets ──
@router.get("/reset-requests")
async def admin_resets(username: str, db: Session = Depends(get_db)):
    _get_superadmin(username, db)
    reqs = db.query(ResetRequest).order_by(ResetRequest.date.desc()).all()
    return [{"id": r.id, "email": r.email, "name": r.name, "status": r.status,
             "date": r.date.isoformat()} for r in reqs]

@router.post("/reset-approve")
async def approve_reset(body: ResetApprove, db: Session = Depends(get_db)):
    _get_superadmin(body.username, db)
    hashed = pwd.hash(body.new_password)
    u = db.query(User).filter(User.email == body.email.lower()).first()
    if u:
        u.password = hashed
    r = db.query(ResetRequest).filter(ResetRequest.email == body.email.lower(), ResetRequest.status == "pending").first()
    if r:
        r.status = "approved"; r.new_password = body.new_password
    db.commit()
    return {"ok": True}

# ── Activity ──
@router.get("/login-activity")
async def admin_activity(username: str, db: Session = Depends(get_db)):
    _get_superadmin(username, db)
    logs = db.query(Activity).order_by(Activity.time.desc()).limit(500).all()
    return [{"id": l.id, "name": l.name, "email": l.email, "action": l.action,
             "detail": l.detail, "time": l.time.isoformat()} for l in logs]

# ── Counts ──
@router.get("/counts")
async def admin_counts(username: str, db: Session = Depends(get_db)):
    _get_admin(username, db)
    return {
        "messages": db.query(Message).filter(Message.is_system == False).count(),
        "orders":   db.query(Order).count(),
        "returns":  db.query(ReturnRequest).filter(ReturnRequest.status == ReturnStatus.pending).count()
    }
