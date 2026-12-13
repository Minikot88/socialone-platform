import server
import term24


def test_key_file_is_trimmed_and_validated(tmp_path, monkeypatch):
    path = tmp_path / 'key'
    key = '24t_' + 'a' * 60
    path.write_text('\ufeff  ' + key + '\n', encoding='utf-8')
    monkeypatch.setenv('SOCIALONE_24TERM_API_KEY_FILE', str(path))
    assert term24.key_value() == key
    path.write_text('unconfirmed-provider-key', encoding='utf-8')
    assert term24.key_value() == ''


def test_missing_key_file_fails_closed(tmp_path, monkeypatch):
    monkeypatch.setenv('SOCIALONE_24TERM_API_KEY_FILE', str(tmp_path / 'missing'))
    monkeypatch.setenv('SOCIALONE_24TERM_API_KEY', 'must-not-fallback')
    assert term24.key_value() == ''


def test_social_secret_is_separate_and_rejects_term_key(tmp_path, monkeypatch):
    path = tmp_path / 'social-key'
    monkeypatch.setenv('SOCIAL_API_KEY_FILE', str(path))
    monkeypatch.setenv('SOCIAL_API_KEY', 'must-not-fallback')
    assert server.provider_key() == ''
    path.write_text('\ufeff fixture-social-key \n', encoding='utf-8')
    assert server.provider_key() == 'fixture-social-key'
    path.write_text('24t_' + 'a' * 60, encoding='utf-8')
    assert server.provider_key() == ''
