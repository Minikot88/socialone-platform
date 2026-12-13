"""Staff must be able to distinguish destination and provenance policy failures."""
from app.api.v1.affiliate import ADMIN_FIELDS, _admin_offer, _public_offer


def test_staff_link_checks_follow_current_distinct_policies_without_public_leak(monkeypatch):
    row = dict.fromkeys(ADMIN_FIELDS)
    row.update(source_url='https://merchant.example/item', destination_url='https://go.example/offer')
    monkeypatch.setenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS', 'go.example')
    monkeypatch.setenv('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS', 'another.example')
    staff = _admin_offer(row)
    assert staff['destination_allowed'] is True
    assert staff['source_allowed'] is False
    monkeypatch.delenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS')
    monkeypatch.setenv('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS', 'merchant.example')
    staff = _admin_offer(row)
    assert staff['destination_allowed'] is False
    assert staff['source_allowed'] is True
    assert not {'destination_allowed', 'source_allowed'} & _public_offer(row).keys()
