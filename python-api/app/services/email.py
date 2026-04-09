import aiosmtplib
from email.message import EmailMessage
from app.config import settings

async def send_email(to: str, subject: str, body: str):
    if not to or not settings.gmail_pass:
        return
    msg = EmailMessage()
    msg["From"]    = f"G69 Kenya <{settings.gmail_user}>"
    msg["To"]      = to
    msg["Subject"] = subject
    msg.set_content(body)
    try:
        await aiosmtplib.send(
            msg,
            hostname="smtp.gmail.com",
            port=587,
            start_tls=True,
            username=settings.gmail_user,
            password=settings.gmail_pass,
        )
        print(f"Email sent to {to}")
    except Exception as e:
        print(f"Email failed: {e}")
