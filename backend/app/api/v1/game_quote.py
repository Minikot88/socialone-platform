"""Typed game quotes with the existing session, CSRF and pricing rules."""

from typing import Annotated, NotRequired, TypedDict

from fastapi import APIRouter, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, ValidationError

from app.api.v1.compatibility import call_domain, request_parameters

router = APIRouter(prefix="/api/v1", tags=["Game top-up"])


class GameQuoteRequest(TypedDict):
    package_id: Annotated[int, Field(ge=1, le=2**31 - 1)]
    uid: NotRequired[Annotated[str, Field(pattern=r"^[!-~]{1,50}$")]]
    coupon: NotRequired[Annotated[str, Field(pattern=r"^[A-Za-z0-9_-]{0,40}$")]]


QUOTE_REQUEST = TypeAdapter(GameQuoteRequest)


class GameQuoteResponse(BaseModel):
    model_config = ConfigDict(strict=True)
    total: int = Field(ge=1)
    coupon: str


@router.post(
    "/game-quote",
    openapi_extra={"requestBody": {"required": True, "content": {
        "application/json": {"schema": QUOTE_REQUEST.json_schema()},
    }}},
)
async def game_quote(request: Request) -> GameQuoteResponse:
    # Keep the compatibility JSON size limit and distinguish omitted UID from null.
    data = await request_parameters(request)
    try:
        payload = QUOTE_REQUEST.validate_python(data, strict=True)
    except ValidationError:
        raise HTTPException(422, "ข้อมูลคำขอไม่ถูกต้อง") from None
    response = await run_in_threadpool(call_domain, request, "game-quote", dict(payload), GameQuoteResponse)
    return GameQuoteResponse.model_validate_json(bytes(response.body))
