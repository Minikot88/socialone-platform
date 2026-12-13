"""Provider-neutral affiliate catalog contracts.

These types are an internal boundary only. They do not describe or assert
compatibility with any marketplace API. No adapter is configured by default.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import StrEnum
from typing import Callable, Literal, Protocol


class CatalogReadStatus(StrEnum):
    DISABLED = "disabled"
    OK = "ok"
    PARTIAL = "partial"
    RATE_LIMITED = "rate_limited"
    FAILED = "failed"


@dataclass(frozen=True, slots=True)
class AffiliateCatalogOffer:
    """Normalized outbound offer fields; never used to fulfill a purchase."""

    provider_product_id: str
    type: Literal["gear", "membership"]
    title: str
    category: str
    merchant: str
    description: str
    region: str
    provider_name: str
    source_name: str
    source_url: str
    destination_url: str
    last_updated: datetime
    brand: str | None = None
    price_minor: int | None = None
    currency: str | None = None
    original_price_minor: int | None = None
    discount_percent: float | None = None
    availability: str | None = None
    availability_checked_at: datetime | None = None
    platforms: tuple[str, ...] = ()
    specifications: tuple[tuple[str, str], ...] = ()
    features: tuple[str, ...] = ()
    subscription_period: str | None = None
    renewal_terms: str | None = None
    cancellation_info: str | None = None
    image_url: str | None = None
    image_rights_note: str | None = None
    image_rights_source_url: str | None = None
    image_rights_checked_at: datetime | None = None
    image_rights_expires_at: datetime | None = None


@dataclass(frozen=True, slots=True)
class AffiliateCatalogReceipt:
    source_name: str
    status: CatalogReadStatus
    observed_at: datetime
    attempted: bool
    offers: tuple[AffiliateCatalogOffer, ...] = ()
    pages_read: int = 0
    next_cursor: str | None = None
    error_code: str | None = None
    notes: tuple[str, ...] = ()


class AffiliateCatalogAdapter(Protocol):
    """Small read-only catalog interface for explicitly configured adapters."""

    def read_catalog(self) -> AffiliateCatalogReceipt: ...


@dataclass(frozen=True, slots=True)
class DisabledAffiliateCatalogAdapter:
    """Safe default: reports disabled without accessing network or credentials."""

    source_name: str = "unconfigured"
    clock: Callable[[], datetime] = field(default=lambda: datetime.now(timezone.utc), repr=False, compare=False)

    def read_catalog(self) -> AffiliateCatalogReceipt:
        return AffiliateCatalogReceipt(
            source_name=self.source_name,
            status=CatalogReadStatus.DISABLED,
            observed_at=self.clock(),
            attempted=False,
            notes=("No provider adapter is configured; no network request was made.",),
        )
