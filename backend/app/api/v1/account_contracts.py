"""Versioned contracts for the account routes served by the legacy domain."""

from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

PasswordInput = Annotated[str, Field(repr=False, json_schema_extra={"writeOnly": True})]


class AccountContract(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, hide_input_in_errors=True)


class EmptyAccountInput(AccountContract):
    pass


class RegisterRequest(AccountContract):
    email: str
    name: str
    password: PasswordInput
    referral: str | None = None


class ProfileRequest(AccountContract):
    name: str


class PasswordChangeRequest(AccountContract):
    current: PasswordInput
    password: PasswordInput


class TicketRequest(AccountContract):
    subject: str
    message: str


class AccountUser(AccountContract):
    # Publish only the public identity projection if the source row gains fields.
    model_config = ConfigDict(extra="ignore")

    id: int
    email: str
    name: str
    role: str
    balance: int
    membership: str
    csrf: str = Field(repr=False)
    is_owner: bool
    permissions: list[str]
    staff_role: str | None


class AccountIdentity(AccountContract):
    user: AccountUser | None
    mode: str
    demo_enabled: bool


class RegisteredAccount(AccountContract):
    user: AccountUser


class AccountUpdate(AccountContract):
    ok: bool


class CheckinResult(AccountContract):
    recorded: bool


class TicketResult(AccountContract):
    id: int


class PortalMembership(AccountContract):
    label: str
    discount: int


class DatedPortalEntry(AccountContract):
    created: str


class PortalOrderActivity(DatedPortalEntry):
    order_id: int
    status: str


class PortalGameNotification(PortalOrderActivity):
    game_name: str


class PortalPayment(DatedPortalEntry):
    channel: str
    amount: int


class PortalCheckin(AccountContract):
    day: str


class PortalTicket(DatedPortalEntry):
    id: int
    subject: str
    message: str
    status: str
    reply: str | None


class PortalAnnouncement(DatedPortalEntry):
    title: str
    message: str


class PortalFaq(AccountContract):
    question: str
    answer: str


class PortalOverview(AccountContract):
    membership: PortalMembership
    referral_code: str
    referred: int
    total_orders: int
    game_count: int
    spent: int
    refills: list[PortalOrderActivity]
    payments: list[PortalPayment]
    checkins: list[PortalCheckin]
    tickets: list[PortalTicket]
    announcements: list[PortalAnnouncement]
    faq: list[PortalFaq]
    game_notifications: list[PortalGameNotification]
    notifications: list[PortalOrderActivity]


GET = {
    "portal": (EmptyAccountInput, PortalOverview),
    "me": (EmptyAccountInput, AccountIdentity),
}

POST = {
    "register": (RegisterRequest, RegisteredAccount),
    "logout": (EmptyAccountInput, AccountUpdate),
    "profile": (ProfileRequest, AccountUpdate),
    "password": (PasswordChangeRequest, AccountUpdate),
    "checkin": (EmptyAccountInput, CheckinResult),
    "ticket": (TicketRequest, TicketResult),
}
