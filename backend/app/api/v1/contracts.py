"""Typed contracts for endpoints prioritized for the Vue client."""
from pydantic import BaseModel, ConfigDict, Field, SecretStr


class Health(BaseModel):
    application: str = "SocialOne"
    status: str = "ok"
    mode: str = "mock"
    database: str = "postgresql"
    fixtures: bool = False


class Login(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    email: str = Field(min_length=3, max_length=120)
    password: SecretStr = Field(min_length=8, max_length=128)


class ErrorResponse(BaseModel):
    error: str
