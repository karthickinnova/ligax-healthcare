from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    debug: bool = False
    secret_key: str = "change-me-in-production-use-env-var"
    allowed_origins: List[str] = ["http://localhost:3000"]
    api_v1_prefix: str = "/api/v1"
    access_token_expire_minutes: int = 30

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
