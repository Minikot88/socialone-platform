"""Local contract tests; these do not assert compatibility with vendor APIs."""
from datetime import datetime, timezone

from app.providers.affiliate_adapter import (
    AffiliateCatalogOffer,
    AffiliateCatalogReceipt,
    CatalogReadStatus,
    DisabledAffiliateCatalogAdapter,
)


def test_unconfigured_adapter_is_deterministically_disabled_without_attempt():
    observed = datetime(2026, 12, 11, 0, 0, tzinfo=timezone.utc)
    adapter = DisabledAffiliateCatalogAdapter(
        source_name="shopee",
        clock=lambda: observed,
    )

    receipt = adapter.read_catalog()

    assert receipt == AffiliateCatalogReceipt(
        source_name="shopee",
        status=CatalogReadStatus.DISABLED,
        observed_at=observed,
        attempted=False,
        notes=("No provider adapter is configured; no network request was made.",),
    )
    assert receipt.offers == ()
    assert receipt.pages_read == 0
    assert receipt.next_cursor is None


def test_normalized_offer_shape_carries_provenance_and_rights_without_commission():
    offer = AffiliateCatalogOffer(
        provider_product_id="merchant-sku-1",
        type="gear",
        title="Licensed controller",
        category="Gaming gear",
        merchant="Example retailer",
        description="Controller description",
        region="TH",
        provider_name="affiliate-network",
        source_name="Example source",
        source_url="https://example.test/catalog/1",
        destination_url="https://example.test/product/1?affiliate=opaque",
        last_updated=datetime(2026, 12, 11, tzinfo=timezone.utc),
        price_minor=59900,
        currency="THB",
        original_price_minor=69900,
        discount_percent=14.29,
        availability="in_stock",
        availability_checked_at=datetime(2026, 12, 11, tzinfo=timezone.utc),
        image_url="https://example.test/images/1.png",
        image_rights_note="Approved commercial usage",
        image_rights_source_url="https://example.test/rights/1",
        image_rights_checked_at=datetime(2026, 12, 11, tzinfo=timezone.utc),
    )

    assert offer.provider_product_id == "merchant-sku-1"
    assert offer.provider_name == "affiliate-network"
    assert offer.source_name == "Example source"
    assert offer.price_minor == 59900 and offer.currency == "THB"
    assert offer.image_rights_source_url == "https://example.test/rights/1"
    assert not hasattr(offer, "commission")
