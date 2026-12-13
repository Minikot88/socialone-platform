"""Typed contracts for the legacy admin routes served by the V4 API."""

from typing import Literal

from pydantic import BaseModel, ConfigDict


class _Request(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class _Response(BaseModel):
    # Some legacy queries select entire rows. Return only declared fields.
    model_config = ConfigDict(strict=True, extra="ignore")


class EmptyAdminRequest(_Request):
    pass


class ServiceRequest(_Request):
    id: int
    price: int
    active: int


class OrderAdvanceRequest(_Request):
    order_id: int
    expected_status: str


class ProviderReadRequest(_Request):
    action: str
    import_drafts: bool = False


class AccountUpdateRequest(_Request):
    id: int
    suspended: int
    membership: str


class CouponRequest(_Request):
    code: str
    discount: int
    active: int


class SupportContentRequest(_Request):
    title: str
    message: str


class TicketReplyRequest(_Request):
    id: int
    reply: str


class CatalogRequest(_Request):
    platform: str
    category: str
    name: str
    description: str
    unit: str
    cost: int
    minimum: int
    maximum: int
    active: int
    refill: int
    cancel: int
    id: int | None = None
    pricing_mode: str | None = None
    price: int | None = None
    markup: int | None = None
    fixed_markup: int | None = None
    minimum_price: int = 0
    review: str = "mock"
    external_id: str | None = None


class SettingsRequest(_Request):
    provider_allowed: int


class RoleRequest(_Request):
    id: int | None = None
    name: str | None = None
    permissions: list[str] | None = None
    delete: bool = False


class RoleAssignmentRequest(_Request):
    id: int
    role_id: int | None = None


class DraftReviewRequest(_Request):
    external_id: str
    note: str
    decision: str


class WalletAdjustmentRequest(_Request):
    customer_id: int
    amount: int
    reason: str
    request_id: str


class LiveOrderRequest(_Request):
    confirmed: bool | None = None
    budget: int | None = None


class AdminSuccessResponse(_Response):
    ok: bool


class OrderAdvanceResponse(AdminSuccessResponse):
    status: str


class RoleResponse(AdminSuccessResponse):
    id: int


class WalletAdjustmentResponse(AdminSuccessResponse):
    duplicate: bool | None = None


class BackupResponse(_Response):
    backup: str


class BlockedLiveOrderResponse(_Response):
    error: str


class OrderStatusCount(_Response):
    current_status: str
    total: int


class DashboardStats(_Response):
    # Permissions control which keys are present. Serialize with exclude_unset.
    orders: int | None = None
    test_revenue: int | None = None
    test_gross_profit: int | None = None
    test_data_class: Literal['QA_FIXTURE', 'SIMULATED'] | None = None
    active_users: int | None = None
    total_users: int | None = None
    status_summary: list[OrderStatusCount] | None = None
    customers: int | None = None


class DashboardOrder(_Response):
    id: int
    service_name: str
    quantity: int
    total: int
    status: str
    created: str
    email: str


class CatalogService(_Response):
    id: int
    name: str
    category: str
    description: str
    cost: int
    price: int
    active: int
    platform: str
    unit: str
    minimum: int
    maximum: int
    refill: int
    cancel: int
    review: str
    external_id: str | None
    minimum_price: int
    rate_unit: int | None = None
    rate_cost_thb: str | None = None
    markup_bps: int | None = None


class ProviderBalance(_Response):
    balance: str
    currency: str


class MockProviderBalance(ProviderBalance):
    mode: Literal["mock"]


class DashboardResponse(_Response):
    stats: DashboardStats
    orders: list[DashboardOrder]
    services: list[CatalogService]
    provider_configured: bool
    mock_provider: MockProviderBalance | None


class StaffRole(_Response):
    id: int
    name: str
    permissions: list[str]


class StaffPermission(_Response):
    code: str
    label: str


class StaffAssignment(_Response):
    id: int
    email: str
    name: str
    suspended: int
    role_id: int | None


class StaffRoles(_Response):
    roles: list[StaffRole]
    permissions: list[StaffPermission]
    assignments: list[StaffAssignment]


class WalletCustomer(_Response):
    id: int
    email: str
    balance: int


class ManagedAccount(WalletCustomer):
    name: str
    role: str
    membership: str
    suspended: int


class LedgerEntry(_Response):
    kind: str
    amount: int
    reference: str
    created: str
    email: str


class ManagedTicket(_Response):
    id: int
    user_id: int
    subject: str
    message: str
    status: str
    reply: str | None
    created: str
    first_response_at: str | None = None


class AuditEntry(_Response):
    id: int
    actor_id: int
    action: str
    subject: str
    created: str


class PriceChange(_Response):
    id: int
    service_id: int
    previous: int
    current: int
    created: str


class ProviderDraftFields(_Response):
    type: str | None = None
    rate: str | None = None
    currency: str | None = None
    min: str | None = None
    max: str | None = None
    refill: bool | None = None
    cancel: bool | None = None
    description: str | None = None
    unit: str | None = None
    rate_unit: str | None = None


class ProviderCatalogEntry(ProviderDraftFields):
    service: str
    name: str
    category: str | None = None


class ProviderDraft(_Response):
    external_id: str
    name: str
    category: str
    imported: str
    available: int
    review_status: str
    review_note: str | None
    fields: ProviderDraftFields


class ProviderBalanceSnapshot(ProviderBalance):
    checked: str


class ProviderSyncEntry(_Response):
    action: str
    outcome: str
    created: str
    summary: str | None


class ProviderCatalog(_Response):
    count: int
    services: list[ProviderCatalogEntry]
    duplicates: int
    rejected: int
    received: int
    truncated: bool


class ProviderSyncSummary(_Response):
    new: int
    changed: int
    removed: int
    unchanged: int
    complete: bool
    received: int
    duplicates: int
    rejected: int


class ProviderReadResponse(_Response):
    mode: Literal["read_only"]
    result: ProviderBalance | ProviderCatalog
    sync: ProviderSyncSummary | None


class Membership(_Response):
    id: str
    label: str
    discount: int


class ManagedCoupon(_Response):
    code: str
    discount: int
    active: int


class OperationsResponse(_Response):
    provider_allowed: bool
    role_data: StaffRoles | None
    users: list[ManagedAccount]
    wallet_customers: list[WalletCustomer]
    ledger: list[LedgerEntry]
    tickets: list[ManagedTicket]
    audit: list[AuditEntry]
    prices: list[PriceChange]
    drafts: list[ProviderDraft]
    provider_balance: ProviderBalanceSnapshot | None
    provider_sync_completed: str | None
    sync: list[ProviderSyncEntry]
    memberships: list[Membership]
    coupons: list[ManagedCoupon]


GET: dict[str, tuple[type[BaseModel], type[BaseModel]]] = {
    "admin/dashboard": (EmptyAdminRequest, DashboardResponse),
    "admin/operations": (EmptyAdminRequest, OperationsResponse),
}

POST: dict[str, tuple[type[BaseModel], type[BaseModel]]] = {
    "admin/advance": (OrderAdvanceRequest, OrderAdvanceResponse),
    "admin/announcement": (SupportContentRequest, AdminSuccessResponse),
    "admin/backup": (EmptyAdminRequest, BackupResponse),
    "admin/catalog": (CatalogRequest, AdminSuccessResponse),
    "admin/coupon": (CouponRequest, AdminSuccessResponse),
    "admin/draft-review": (DraftReviewRequest, AdminSuccessResponse),
    "admin/faq": (SupportContentRequest, AdminSuccessResponse),
    "admin/live-order": (LiveOrderRequest, BlockedLiveOrderResponse),
    "admin/provider": (ProviderReadRequest, ProviderReadResponse),
    "admin/role": (RoleRequest, RoleResponse),
    "admin/role-assignment": (RoleAssignmentRequest, AdminSuccessResponse),
    "admin/service": (ServiceRequest, AdminSuccessResponse),
    "admin/settings": (SettingsRequest, AdminSuccessResponse),
    "admin/ticket": (TicketReplyRequest, AdminSuccessResponse),
    "admin/user": (AccountUpdateRequest, AdminSuccessResponse),
    "admin/wallet-adjust": (WalletAdjustmentRequest, WalletAdjustmentResponse),
}
