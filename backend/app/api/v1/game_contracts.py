"""Typed boundaries for the existing game top-up domain routes."""

from typing import Annotated, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, RootModel


def require_boolean(value: object) -> bool:
    if not isinstance(value, bool):
        raise ValueError("Expected a boolean")
    return value


TrueValue = Annotated[Literal[True], BeforeValidator(require_boolean)]
FalseValue = Annotated[Literal[False], BeforeValidator(require_boolean)]


class GameContract(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class GameEmptyQuery(GameContract):
    pass


class GameOrderDetailQuery(GameContract):
    # Omitted and invalid IDs are handled by the domain's existing 400 check.
    id: str = ""


class GameQuoteRequest(GameContract):
    package_id: int = Field(ge=1, le=2**31 - 1)
    uid: str = Field(default="", pattern=r"^[!-~]{1,50}$")
    coupon: str = Field(default="", pattern=r"^[A-Za-z0-9_-]{0,40}$")
    # Existing callers can send the same payload to quote and checkout.
    reference: str = ""
    expected_total: int = 0
    mode: str = "MOCK"


class GameQuoteResponse(GameContract):
    total: int = Field(ge=1)
    coupon: str


class GameOrderRequest(GameContract):
    package_id: int
    uid: str
    reference: str
    expected_total: int
    coupon: str = ""
    mode: str = "MOCK"


class GameIdResponse(GameContract):
    id: int


class GameOrderResponse(GameIdResponse):
    duplicate: bool


class GameMetadataRequest(GameContract):
    id: int
    category: str = ""


class GameImageRequest(GameContract):
    id: int
    approve: int
    note: str


class GameFixtureRequest(GameContract):
    code: str | int
    external_id: str | int
    game_name: str
    name: str
    cost: str | int
    description: str


class GamePriceRequest(GameContract):
    confirmed: TrueValue
    id: int
    amount: int
    mode: str = "fixed"
    minimum_profit: int = 0
    promotion: int | Literal[""] | None = None


class GamePublishRequest(GameContract):
    id: int
    publish: int
    note: str


class GameFinalizeRequest(GameContract):
    id: int
    status: str


class GameOkResponse(GameContract):
    ok: TrueValue


class GameImageResponse(GameOkResponse):
    status: Literal["pending", "disabled"] | None = None


class GameLiveIntentRequest(GameContract):
    package_id: int
    uid: str
    cap: str | int
    reason: str


class GameLiveIntentReplay(GameIdResponse):
    status: Literal["held_no_spend_guarantee"]
    dispatched: FalseValue


class GameLiveIntentHeld(GameLiveIntentReplay):
    reference: str
    uid: str
    game: str
    package: str
    cap: str
    cost: str
    balance: str


class GameLiveIntentResponse(RootModel[GameLiveIntentHeld | GameLiveIntentReplay]):
    pass


class GameProviderRequest(GameContract):
    action: str
    code: str | int | None = None


class GameProviderSyncCounts(GameContract):
    games: int
    packages: int


class GameProviderSyncResult(GameProviderSyncCounts):
    preserved_incomplete: int | None = Field(default=None, ge=1)


class GameProviderWallet(GameContract):
    balance: str
    currency: Literal["THB"]


class GameProviderService(GameContract):
    service: str
    name: str
    category: str
    rate: str
    type: Literal["Package"]
    min: Literal["1"]
    max: Literal["1"]
    dripfeed: FalseValue
    refill: FalseValue
    cancel: FalseValue


class GameProviderActionResponse(GameContract):
    result: GameProviderSyncResult | GameProviderWallet | list[GameProviderService]


class GameExistingStatusRequest(GameContract):
    provider_order_id: str | int
    reason: str
    follow: bool = False


class GameExistingStatusResponse(GameContract):
    id: str
    status: str
    provider_status: str
    price: str | None
    refunded: bool | None
    tracked: bool


class GameV2StatusRequest(GameContract):
    orders: str
    reason: str


class GameV2OrderStatus(GameContract):
    status: str
    provider_status: str
    charge: str
    currency: Literal["THB"]
    start_count: str | None = None
    remains: str | None = None


class GameV2OrderNotFound(GameContract):
    error: Literal["ORDER_NOT_FOUND"]


class GameV2StatusResponse(GameContract):
    result: dict[str, GameV2OrderStatus | GameV2OrderNotFound]


class GamePublicMedia(GameContract):
    image_alt: str | None = None
    image_credit: str | None = None


class GamePublicPackage(GamePublicMedia):
    id: int
    name: str
    retail: int
    image: str | None = None


class GamePublicProduct(GamePublicMedia):
    id: int
    name: str
    description: str
    source: Literal["mock", "live"]
    popular: int | None
    category: str | None
    image: str | None
    packages: list[GamePublicPackage]


class GameStoreResponse(GameContract):
    games: list[GamePublicProduct]


class GameHistoryOrder(GameContract):
    id: int
    mode: str
    game_name: str
    package_name: str
    uid: str
    retail: int
    status: str
    created: str


class GameAdminHistoryOrder(GameHistoryOrder):
    provider_order_id: str | None
    poll_state: str | None


class GameOrderDetail(GameHistoryOrder):
    coupon: str | None
    provider_order_id: str | None = None
    reference: str | None = None


class GameOrderEvent(GameContract):
    status: str
    created: str


class GameProviderOrderSnapshot(GameContract):
    id: str
    order_id: str | None = None
    status: str
    provider_status: str
    price: str | None
    refunded: bool | None
    product_code: str | None = None
    package_id: str | None = None
    uid: str | None = None
    game_name: str | None = None
    package_name: str | None = None
    reference: str | None = None
    failure_reason: str | None = None
    created_at: str | None = None


class GameApproval(GameContract):
    cap: str
    balance: str | None
    state: str


class GameOrderDetailResponse(GameContract):
    order: GameOrderDetail
    events: list[GameOrderEvent]
    provider: GameProviderOrderSnapshot | None = None
    approval: list[GameApproval] | None = None


class GameDiscrepancy(GameContract):
    id: int
    reason: str
    expected: str | None
    actual: str | None


class GameFinanceTotals(GameContract):
    demo_revenue: int
    demo_profit_thb: str
    demo_refunds: int
    provider_debit_thb: str
    provider_refund_thb: str
    provider_ledger_scope: Literal["OBSERVED_QA_TEST_ONLY"]


class GameReviewQueueEntry(GameContract):
    order_id: int
    state: str
    attempts: int | None
    deadline: int | None


class GameProviderLedgerEntry(GameContract):
    order_id: int
    kind: str
    amount: str
    currency: Literal["THB"]
    created: str


class GameHistoryResponse(GameContract):
    orders: list[GameHistoryOrder]
    # Legacy envelopes contain these placeholders even for customer history.
    discrepancies: Annotated[list[None], Field(max_length=0)]
    finance_totals: None
    review_queue: Annotated[list[None], Field(max_length=0)]
    provider_ledger: Annotated[list[None], Field(max_length=0)]


class GameAdminOrdersResponse(GameContract):
    orders: list[GameAdminHistoryOrder]
    discrepancies: list[GameDiscrepancy]
    finance_totals: GameFinanceTotals | None
    review_queue: list[GameReviewQueueEntry]
    provider_ledger: list[GameProviderLedgerEntry]


class GameCatalogPackage(GameContract):
    id: int
    game_id: int
    external_id: str
    name: str
    cost: str
    retail: int | None
    available: int
    published: int
    review_note: str | None
    reviewed_by: int | None
    checked: str
    promotion: int | None
    minimum_profit: int | None
    game_name: str
    source: Literal["mock", "live"]
    code: str
    image_url: str | None
    kind: str


class GameCatalogProduct(GameContract):
    id: int
    name: str
    category: str | None
    popular: int | None
    approved_image: str | None
    image_url: str | None
    min_price: str | None


class GamePriceHistoryEntry(GameContract):
    id: int
    package_id: int
    cost: str
    retail: int | None
    actor: int | None
    created: str


class GameAdminCatalogResponse(GameContract):
    packages: list[GameCatalogPackage]
    games: list[GameCatalogProduct]
    prices: list[GamePriceHistoryEntry]


class GameProviderCapabilities(GameContract):
    catalog: bool
    detail: bool
    balance: bool
    status: bool
    multi_status_v2: bool
    legacy_catalog: bool
    submit: FalseValue
    refund_reconciliation: bool
    cancel: FalseValue
    refill: FalseValue
    inputs: list[str]


class GameProviderWarnings(GameContract):
    low_funds: bool
    threshold: str | None
    last_catalog_sync: str | None
    catalog_stale: bool


class GameProviderBalanceSnapshot(GameProviderWallet):
    checked: str


class GameProviderSyncEntry(GameContract):
    id: int
    action: str
    outcome: str
    games: int | None
    packages: int | None
    latency_ms: int | None
    created: str


class GameProviderAuditEntry(GameContract):
    actor_id: int
    action: str
    subject: str
    created: str


class GameProviderSourceCounts(GameProviderSyncCounts):
    source: Literal["mock", "live"]


class GameProviderResponse(GameContract):
    read_enabled: bool
    legacy_enabled: bool
    key_configured: bool
    live_dispatch: FalseValue
    read_limit: int
    sync_interval: int
    capabilities: GameProviderCapabilities
    warnings: GameProviderWarnings
    balance: list[GameProviderBalanceSnapshot]
    sync: list[GameProviderSyncEntry]
    audit: list[GameProviderAuditEntry]
    counts: list[GameProviderSourceCounts]


GET: dict[str, tuple[type[BaseModel], type[BaseModel]]] = {
    "game-store": (GameEmptyQuery, GameStoreResponse),
    "game-history": (GameEmptyQuery, GameHistoryResponse),
    "game-order-detail": (GameOrderDetailQuery, GameOrderDetailResponse),
    "admin/game-catalog": (GameEmptyQuery, GameAdminCatalogResponse),
    "admin/game-orders": (GameEmptyQuery, GameAdminOrdersResponse),
    "admin/game-provider": (GameEmptyQuery, GameProviderResponse),
}

POST: dict[str, tuple[type[BaseModel], type[BaseModel]]] = {
    "game-quote": (GameQuoteRequest, GameQuoteResponse),
    "game-order": (GameOrderRequest, GameOrderResponse),
    "admin/game-metadata": (GameMetadataRequest, GameOkResponse),
    "admin/game-image": (GameImageRequest, GameImageResponse),
    "admin/game-fixture": (GameFixtureRequest, GameIdResponse),
    "admin/game-price": (GamePriceRequest, GameOkResponse),
    "admin/game-publish": (GamePublishRequest, GameOkResponse),
    "admin/game-finalize": (GameFinalizeRequest, GameOkResponse),
    "admin/game-live-intent": (GameLiveIntentRequest, GameLiveIntentResponse),
    "admin/game-provider": (GameProviderRequest, GameProviderActionResponse),
    "admin/game-existing-status": (GameExistingStatusRequest, GameExistingStatusResponse),
    "admin/game-v2-status": (GameV2StatusRequest, GameV2StatusResponse),
}
