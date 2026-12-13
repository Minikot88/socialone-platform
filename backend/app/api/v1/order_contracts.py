"""Wire contracts for the legacy simulated service orders and TEST wallet."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class OrderContract(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class NoOrderQuery(OrderContract):
    pass


class MockStatusQuery(OrderContract):
    id: list[str] = Field(default_factory=list)


class OrderDetailQuery(OrderContract):
    id: str | None = None


class QuoteRequest(OrderContract):
    service_id: int
    quantity: int
    coupon: str | None = None


class OrderQuoteRequest(QuoteRequest):
    # A repeat quote can carry the original purchase identifiers. These never set the price.
    target: str | None = None
    request_id: str | None = None


class MockOrdersRequest(OrderContract):
    # Partial input reaches the existing mode, role, and provider checks.
    # New batches require a confirmed total. Existing batches can replay without one.
    service_id: int | None = None
    quantity: int | None = None
    coupon: str | None = None
    targets: list[str] | None = None
    expected_total: int | None = None
    request_id: str | None = None
    mode: str = "TEST"


class OrderActionRequest(OrderContract):
    order_id: int
    action: str


class TopupRequest(OrderContract):
    amount: int
    request_id: str


class PaymentRequest(TopupRequest):
    channel: str


class OrderRequest(QuoteRequest):
    target: str
    request_id: str
    expected_total: int | None = None
    mode: str = "TEST"


class CancelRequest(OrderContract):
    order_id: int


class ServiceRow(OrderContract):
    id: int
    name: str
    platform: str
    category: str
    description: str
    price: int
    unit: str
    minimum: int
    maximum: int
    active: int
    refill: int
    cancel: int
    source: Literal["mock", "24social"] | None = None
    is_sample: bool | None = None


class ServicesResponse(OrderContract):
    services: list[ServiceRow]


StoredOrderStatus = Literal["pending", "processing", "completed", "cancelled"]
VisibleOrderStatus = StoredOrderStatus | Literal["refunded"]


class OrderFields(OrderContract):
    id: int
    service_name: str
    target: str
    quantity: int
    total: int
    created: str


class OrderRow(OrderFields):
    status: VisibleOrderStatus


class OrdersResponse(OrderContract):
    orders: list[OrderRow]


class LedgerEntry(OrderContract):
    kind: str
    amount: int
    reference: str
    created: str


class WalletResponse(OrderContract):
    balance: int
    ledger: list[LedgerEntry]


class MockStatusResponse(OrderContract):
    statuses: dict[int, VisibleOrderStatus]


class DetailedOrderRow(OrderFields):
    status: StoredOrderStatus
    refill: int
    cancel: int
    refunded: bool
    mode: Literal["TEST"]


class OrderEventRow(OrderContract):
    status: str
    created: str


class OrderDetailResponse(OrderContract):
    order: DetailedOrderRow
    events: list[OrderEventRow]
    refills: list[OrderEventRow]


class QuoteResponse(OrderContract):
    subtotal: int
    total: int
    discount: int
    minimum_applied: bool


class MockOrdersResponse(OrderContract):
    orders: list[int]


class OrderAcknowledgement(OrderContract):
    ok: bool


class TopupResponse(OrderAcknowledgement):
    balance: int


class OrderResponse(OrderContract):
    order: int
    status: StoredOrderStatus
    duplicate: bool | None = None


class CancelResponse(OrderAcknowledgement):
    status: Literal["cancelled"]


GET: dict[str, tuple[type[BaseModel], type[BaseModel]]] = {
    "services": (NoOrderQuery, ServicesResponse),
    "orders": (NoOrderQuery, OrdersResponse),
    "wallet": (NoOrderQuery, WalletResponse),
    "mock-status": (MockStatusQuery, MockStatusResponse),
    "order-detail": (OrderDetailQuery, OrderDetailResponse),
}

POST: dict[str, tuple[type[BaseModel], type[BaseModel]]] = {
    "quote": (OrderQuoteRequest, QuoteResponse),
    "mock-orders": (MockOrdersRequest, MockOrdersResponse),
    "order-action": (OrderActionRequest, OrderAcknowledgement),
    "payment": (PaymentRequest, OrderAcknowledgement),
    "topup": (TopupRequest, TopupResponse),
    "order": (OrderRequest, OrderResponse),
    "cancel": (CancelRequest, CancelResponse),
}
