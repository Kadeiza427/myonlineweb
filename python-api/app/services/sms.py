import httpx
from app.config import settings

async def send_sms(phone: str, message: str):
    if not phone or not settings.at_api_key:
        return
    intl = phone if phone.startswith("+") else "+254" + phone.lstrip("0")
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                "https://api.africastalking.com/version1/messaging",
                headers={
                    "apiKey": settings.at_api_key,
                    "Accept": "application/json",
                },
                data={
                    "username": settings.at_username,
                    "to": intl,
                    "message": message,
                    "from": "G69Kenya",
                },
                timeout=10,
            )
        print(f"SMS sent: {resp.text}")
    except Exception as e:
        print(f"SMS failed: {e}")
