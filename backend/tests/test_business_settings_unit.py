"""Pure validation and confirmation contracts for business settings."""
import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.api.v1.business_settings import Settings, _changes, _require_confirmation

DEFAULTS = {
    'minimum_markup_bps': 0, 'checkout_fee_bps': 0, 'checkin_points': 1,
    'referral_points': 1, 'refund_window_hours': 72, 'notify_restock': True,
    'notify_new_products': True, 'notify_price_changes': True, 'notify_promotions': True,
    'notify_game_updates': True, 'affiliate_enabled': True,
}


@pytest.mark.parametrize('field,value', [
    ('minimum_markup_bps', -1), ('minimum_markup_bps', 100001),
    ('checkout_fee_bps', -1), ('checkout_fee_bps', 2001),
    ('checkin_points', -1), ('referral_points', 101), ('refund_window_hours', 0),
    ('notify_promotions', 1), ('affiliate_enabled', 'false'),
])
def test_business_settings_reject_out_of_bounds_or_non_boolean_values(field, value):
    with pytest.raises(ValidationError):
        Settings.model_validate({**DEFAULTS, field: value})


def test_preview_diff_contains_only_real_changes():
    proposed = {**DEFAULTS, 'checkout_fee_bps': 125}
    assert _changes(DEFAULTS, proposed) == [
        {'field': 'checkout_fee_bps', 'before': 0, 'after': 125},
    ]
    assert _changes(DEFAULTS, DEFAULTS) == []


def test_settings_apply_requires_explicit_confirmation():
    with pytest.raises(HTTPException) as rejected:
        _require_confirmation(False)
    assert rejected.value.status_code == 422
