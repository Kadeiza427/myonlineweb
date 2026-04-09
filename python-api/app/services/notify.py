from sqlalchemy.orm import Session
from app.services.email import send_email
from app.services.sms import send_sms
from app.models.models import Message

def _items_str(items) -> str:
    return ", ".join(f"{i['name']} x{i['qty']}" if isinstance(i, dict) else f"{i.name} x{i.qty}" for i in (items or []))

async def notify_delivery(order, db: Session):
    user   = order.user if isinstance(order.user, dict) else {}
    name   = user.get("name", "Customer")
    email  = user.get("email", "")
    phone  = user.get("phone", "")
    items  = _items_str(order.items)
    pickup = order.pickup or "your selected pickup station"
    total  = f"KSh {order.total:,.0f}"

    await send_email(email,
        "\U0001f3e0 Your Order Has Arrived \u2014 G69 Kenya",
        f"Hello {name},\n\nYour order is ready for pickup.\n\nItems: {items}\nPickup: {pickup}\nTotal: {total}\n\nBring a valid ID.\n\n\u2014 G69 Kenya Team"
    )
    await send_sms(phone, f"G69 Kenya: Hi {name}, your order ({items}) is ready at {pickup}. Bring your ID. Thank you!")

    if email:
        db.add(Message(
            name="G69 Kenya", email=email,
            text=f"\U0001f3e0 Your order is ready at {pickup}! Items: {items}. Total: {total}. Bring a valid ID.",
            is_system=True
        ))
        db.commit()

async def notify_cancellation(order, outcome: str, db: Session):
    user     = order.user if isinstance(order.user, dict) else {}
    name     = user.get("name", "Customer")
    email    = user.get("email", "")
    phone    = user.get("phone", "")
    items    = _items_str(order.items)
    oid      = order.id
    approved = outcome == "approved"

    await send_email(email,
        f"\u2705 Order #{oid} Cancellation Confirmed \u2014 G69 Kenya" if approved
        else f"\u274c Order #{oid} Cancellation Declined \u2014 G69 Kenya",
        (f"Hello {name},\n\nYour cancellation for Order #{oid} is APPROVED.\nItems: {items}\n\nRefund in 3\u20135 business days if applicable.\n\n\u2014 G69 Kenya Team"
         if approved else
         f"Hello {name},\n\nYour cancellation for Order #{oid} was DECLINED.\nItems: {items}\n\nYour order is still active.\n\n\u2014 G69 Kenya Team")
    )
    await send_sms(phone,
        f"G69 Kenya: Hi {name}, cancellation for Order #{oid} APPROVED. Refund in 3-5 days if applicable." if approved
        else f"G69 Kenya: Hi {name}, cancellation for Order #{oid} DECLINED. Order still active. Contact us."
    )
    if email:
        db.add(Message(
            name="G69 Kenya", email=email,
            text=(f"\u2705 Your cancellation for Order #{oid} ({items}) was approved. Refund in 3\u20135 days if applicable."
                  if approved else
                  f"\u274c Your cancellation for Order #{oid} ({items}) was declined. Your order remains active."),
            is_system=True
        ))
        db.commit()

async def notify_admin_approval(admin_email: str, admin_phone: str, username: str, action: str):
    approved = action == "approve"
    await send_email(admin_email,
        "\u2705 Admin Access Approved \u2014 G69 Kenya" if approved else "\u274c Admin Access Rejected \u2014 G69 Kenya",
        (f"Hello {username},\n\nYour admin access has been APPROVED. You can now log in.\n\n\u2014 G69 Kenya System"
         if approved else
         f"Hello {username},\n\nYour admin access request was REJECTED.\n\n\u2014 G69 Kenya System")
    )
    await send_sms(admin_phone,
        f"G69 Kenya: Hello {username}, your admin access is APPROVED." if approved
        else f"G69 Kenya: Hello {username}, your admin access was REJECTED."
    )
