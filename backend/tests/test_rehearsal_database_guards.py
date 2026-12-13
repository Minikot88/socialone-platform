import pytest
from conftest import is_rehearsal_migrator_url


def test_rehearsal_migrator_guard_accepts_only_the_exact_local_target():
    assert is_rehearsal_migrator_url(
        'postgresql+psycopg://socialone_migrator:synthetic@127.0.0.1:55433/socialone_r2_rehearsal'
    )


@pytest.mark.parametrize('value', [
    'postgresql+psycopg://socialone_migrator:synthetic@postgres:5432/socialone_db',
    'postgresql+psycopg://socialone_app:synthetic@127.0.0.1:55433/socialone_r2_rehearsal',
    'postgresql+psycopg://socialone_migrator:synthetic@127.0.0.1:55432/socialone_r2_rehearsal',
    'postgresql+psycopg://socialone_migrator:synthetic@127.0.0.1:55433/socialone_db',
    'postgresql+psycopg://socialone_migrator:synthetic@127.0.0.1:55433/socialone_r2_rehearsal?sslmode=disable',
    'not a database URL',
])
def test_rehearsal_migrator_guard_rejects_any_other_target(value):
    assert not is_rehearsal_migrator_url(value)
