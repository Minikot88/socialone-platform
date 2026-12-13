"""Delivery projection and contracts for separately authorized external adapters."""
from collections.abc import Mapping
from dataclasses import dataclass, field
from typing import Literal, Protocol

ExternalChannel = Literal['email', 'line', 'discord', 'web_push']
SUPPORTED_EXTERNAL_CHANNELS = frozenset({'email', 'line', 'discord', 'web_push'})


@dataclass(frozen=True)
class ExternalRecipient:
    user_id: int
    channel: ExternalChannel
    destination: str = field(repr=False)
    verified: bool = False
    consented: bool = False


class ExternalAdapter(Protocol):
    def send(self, destination: str, message: str, *, idempotency_key: str) -> None: ...


@dataclass(frozen=True)
class ExternalDelivery:
    # A future sender must supply explicit operational permission as well as
    # current channel consent and a verified destination resolved server-side.
    authorized_channels: frozenset[ExternalChannel] = frozenset()
    configured_adapters: Mapping[ExternalChannel, ExternalAdapter] = field(default_factory=dict, repr=False)

    def send_inbox_alert(self, user_id: int, event_id: int, recipient: ExternalRecipient) -> bool:
        destination = recipient.destination
        if (recipient.user_id != user_id or not recipient.consented or not recipient.verified
                or not isinstance(destination, str) or not destination.strip()
                or recipient.channel not in SUPPORTED_EXTERNAL_CHANNELS
                or recipient.channel not in self.authorized_channels):
            return False
        adapter = self.configured_adapters.get(recipient.channel)
        if adapter is None:
            return False
        adapter.send(recipient.destination, 'คุณมีการแจ้งเตือนใหม่ใน SocialOne',
                     idempotency_key=f'socialone:{recipient.channel}:{user_id}:{event_id}')
        return True


DELIVERY_STATUS = """
    SELECT e.id AS event_id,e.kind,'in_app' AS channel,
        CASE WHEN e.failed_at IS NOT NULL THEN 'failed'
             WHEN e.processed_at IS NOT NULL AND d.delivered_count>0 THEN 'delivered'
             WHEN e.processed_at IS NOT NULL THEN 'skipped'
             WHEN e.attempts>0 THEN 'retrying' ELSE 'queued' END AS status,
        d.delivered_count,e.attempts,e.last_error,e.last_failure_at,
        e.next_attempt_at,e.published_at,e.processed_at,e.failed_at
    FROM market_outbox e CROSS JOIN LATERAL (
        SELECT count(*) AS delivered_count FROM market_notifications n WHERE n.event_id=e.id
    ) d
"""
