import pytest
from pydantic import ValidationError

from app.api.v1.studio import StudioItem, Transition, _public_clause


def _payload(**overrides):
    return {
        'slug':'editorial-item', 'kind':'news', 'title':'Editorial title', 'summary':'Summary', 'body':'Editorial summary in our own words.',
        'source_url':'https://publisher.com/news', 'source_owner':'Publisher',
        'license_note':'Official press information; reuse reviewed by staff.',
        **overrides,
    }


def test_studio_editor_allows_manual_or_simulation_but_never_self_certifies_import_or_fixture():
    assert StudioItem.model_validate(_payload()).data_source is None
    assert StudioItem.model_validate(_payload(data_source='SIMULATED')).data_source == 'SIMULATED'
    for origin in ('VERIFIED_IMPORT','QA_FIXTURE','LIVE_API'):
        with pytest.raises(ValidationError):
            StudioItem.model_validate(_payload(data_source=origin))


def test_simulated_publication_stays_labeled_and_qa_fixtures_are_excluded():
    clause = _public_clause()
    assert "data_source IN ('MANUAL','SIMULATED','VERIFIED_IMPORT')" in clause
    assert "data_source<>'VERIFIED_IMPORT' OR source_evidence LIKE 'https://%'" in clause
    assert 'rights_reviewer_id IS NOT NULL' in clause
    assert 'QA_FIXTURE' not in clause


def test_promote_action_carries_explicit_reviewable_evidence():
    action = Transition(action='promote', proof='https://publisher.com/rights')
    assert action.action == 'promote'
