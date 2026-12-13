"""Local uploaded media health validates generated IDs and stored raster bytes."""
from io import BytesIO

from PIL import Image

from app.game_content import local_media_health


def image_bytes(image_format):
    output = BytesIO()
    Image.new('RGB', (8, 6), 'teal').save(output, format=image_format)
    return output.getvalue()


def test_local_png_health_uses_exact_generated_url_and_bytes(tmp_path, monkeypatch):
    monkeypatch.setenv('SOCIALONE_MEDIA_DIR', str(tmp_path))
    name = '0123456789abcdef0123456789abcdef.png'
    (tmp_path / name).write_bytes(image_bytes('PNG'))
    assert local_media_health('/api/v1/media/' + name) == (200, 'image/png')


def test_local_jpeg_health_checks_extension_and_image_signature(tmp_path, monkeypatch):
    monkeypatch.setenv('SOCIALONE_MEDIA_DIR', str(tmp_path))
    name = '0123456789abcdef0123456789abcdef.jpg'
    (tmp_path / name).write_bytes(image_bytes('JPEG'))
    assert local_media_health('/api/v1/media/' + name) == (200, 'image/jpeg')
    (tmp_path / name).write_bytes(image_bytes('PNG'))
    assert local_media_health('/api/v1/media/' + name) == (None, '')


def test_local_health_rejects_traversal_untrusted_paths_and_missing_files(tmp_path, monkeypatch):
    monkeypatch.setenv('SOCIALONE_MEDIA_DIR', str(tmp_path))
    assert local_media_health('/api/v1/media/../secret.png') is None
    assert local_media_health('/api/v1/media/0123456789abcdef0123456789abcdef.svg') is None
    assert local_media_health('/api/v1/media/0123456789abcdef0123456789abcdef.png') == (None, '')


def test_local_health_rejects_symlinked_file(tmp_path, monkeypatch):
    monkeypatch.setenv('SOCIALONE_MEDIA_DIR', str(tmp_path))
    target = tmp_path / 'target.png'
    target.write_bytes(image_bytes('PNG'))
    link = tmp_path / '0123456789abcdef0123456789abcdef.png'
    try:
        link.symlink_to(target)
    except OSError:
        return
    assert local_media_health('/api/v1/media/' + link.name) == (None, '')
