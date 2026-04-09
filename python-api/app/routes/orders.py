from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import Order, OrderStatus
from app.schemas.schemas import OrderCreate, OrderCancel
from app.services.notify import notify_cancellation

router = APIRouter()

@router.post("/")
async def place_order(body: OrderCreate, db: Session = Depends(get_db)):
    order = Order(
        user=body.user,
        items=[i.model_dump() for i in body.items],
        total=body.total,
        pickup=body.pickup,
        payment=body.payment
    )
    db.add(order); db.commit(); db.refresh(order)
    return {"ok": True, "orderId": order.id}

@router.get("/my")
async def my_orders(email: str = Query(...), db: Session = Depends(get_db)):
    orders = db.query(Order).filter(Order.user["email"].as_string() == email.lower()).order_by(Order.created_at.desc()).all()
    return [{"id": o.id, "user": o.user, "items": o.items, "total": o.total,
             "pickup": o.pickup, "payment": o.payment, "status": o.status,
             "deliveryDate": o.delivery_date, "adminNote": o.admin_note,
             "createdAt": o.created_at.isoformat()} for o in orders]

@router.post("/cancel")
async def cancel_order(body: OrderCancel, db: Session = Depends(get_db)):
    o = db.query(Order).filter(Order.id == body.order_id).first()
    if not o:
        raise HTTPException(404, "Order not found.")
    if o.user.get("email", "").lower() != body.email.lower():
        raise HTTPException(403, "Not your order.")
    if o.status != OrderStatus.pending:
        raise HTTPException(400, "Only pending orders can be cancelled.")
    o.status = OrderStatus.cancelled
    db.commit()
    await notify_cancellation(o, "approved", db)
    return {"ok": True}
