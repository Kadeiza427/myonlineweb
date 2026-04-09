from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str = "sqlite:///./g69kenya.db"
    secret_key: str = "changeme"
    gmail_user: str = ""
    gmail_pass: str = ""
    at_api_key: str = ""
    at_username: str = "sandbox"
    admin_default_pass: str = "admin1234"
    port: int = 8000

    class Config:
        env_file = ".env"

settings = Settings()
