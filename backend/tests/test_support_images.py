"""Exercise the support attachment model with small, generated images."""
from base64 import b64decode, b64encode
from io import BytesIO

import pytest
from PIL import Image, ImageChops, PngImagePlugin
from pydantic import ValidationError

from app.api.v1.care import Attachment


def encode_image(image: Image.Image, image_format: str, **options) -> bytes:
    buffer = BytesIO()
    image.save(buffer, format=image_format, **options)
    return buffer.getvalue()


def attach(name: str, content: bytes) -> bytes:
    attachment = Attachment(name=name, data=b64encode(content).decode('ascii'))
    return b64decode(attachment.data, validate=True)


def test_png_keeps_pixels_and_transparency_and_strips_metadata():
    source = Image.new('RGBA', (8, 6), (45, 110, 179, 127))
    source.putpixel((1, 1), (17, 80, 100, 0))
    metadata = PngImagePlugin.PngInfo()
    metadata.add_text('Description', 'Synthetic support note')
    original = encode_image(source, 'PNG', pnginfo=metadata)

    canonical = attach('support.PNG', original)

    with Image.open(BytesIO(canonical)) as result:
        assert result.format == 'PNG'
        assert result.size == source.size
        assert result.convert('RGBA').tobytes() == source.tobytes()
        assert result.text == {}
        assert b'Synthetic support note' not in canonical


def test_png_preserves_color_key_transparency():
    source = Image.new('RGB', (4, 4), 'navy')
    source.putpixel((0, 0), (0, 0, 0))
    original = encode_image(source, 'PNG', transparency=(0, 0, 0))

    canonical = attach('support.png', original)

    with Image.open(BytesIO(canonical)) as result:
        rgba = result.convert('RGBA')
        assert rgba.getpixel((0, 0)) == (0, 0, 0, 0)
        assert rgba.getpixel((1, 1)) == (0, 0, 128, 255)


def test_jpeg_keeps_visual_orientation_and_removes_exif_and_comments():
    source = Image.new('RGB', (12, 8), (45, 110, 179))
    exif = Image.Exif()
    exif[274] = 6  # Rotate 90 degrees clockwise for display.
    exif[270] = 'Synthetic camera note'
    original = encode_image(source, 'JPEG', exif=exif, comment=b'Synthetic comment')

    canonical = attach('support.JpEg', original)

    with Image.open(BytesIO(original)) as decoded:
        expected = decoded.transpose(Image.Transpose.ROTATE_270)
    with Image.open(BytesIO(canonical)) as result:
        assert result.format == 'JPEG'
        assert result.size == expected.size
        assert max(channel[1] for channel in ImageChops.difference(result, expected).getextrema()) <= 3
        assert not result.getexif()
        assert 'comment' not in result.info


@pytest.mark.parametrize(('name', 'actual_format'), [('image.jpg', 'PNG'), ('image.png', 'JPEG')])
def test_attachment_rejects_format_and_extension_mismatch(name, actual_format):
    original = encode_image(Image.new('RGB', (4, 4)), actual_format)
    with pytest.raises(ValidationError):
        attach(name, original)


@pytest.mark.parametrize(('name', 'image_format'), [('image.png', 'PNG'), ('image.jpg', 'JPEG')])
def test_attachment_rejects_truncated_pixels(name, image_format):
    original = encode_image(Image.new('RGB', (8, 8)), image_format)
    with pytest.raises(ValidationError):
        attach(name, original[:-8])


def test_attachment_rejects_invalid_png_structure_with_correct_boundary_bytes():
    original = encode_image(Image.new('RGB', (4, 4)), 'PNG')
    with pytest.raises(ValidationError):
        attach('image.png', original[:8] + original[-12:])


def test_attachment_verifies_png_checksum_before_decoding():
    original = bytearray(encode_image(Image.new('RGB', (4, 4)), 'PNG'))
    chunk_type = original.index(b'IDAT')
    chunk_length = int.from_bytes(original[chunk_type - 4:chunk_type], 'big')
    original[chunk_type + 4 + chunk_length] ^= 1  # Alter only the checksum.
    with pytest.raises(ValidationError):
        attach('image.png', bytes(original))


@pytest.mark.parametrize(('edge_limit', 'pixel_limit'), [(7, 100), (20, 63)])
def test_attachment_applies_dimension_bounds_before_decoding(monkeypatch, edge_limit, pixel_limit):
    from app import support_images

    original = encode_image(Image.new('RGB', (8, 8)), 'PNG')
    monkeypatch.setattr(support_images, 'MAX_IMAGE_EDGE', edge_limit)
    monkeypatch.setattr(support_images, 'MAX_IMAGE_PIXELS', pixel_limit)

    def unexpected_load(_image):
        pytest.fail('Pixel data was read before dimension validation')

    monkeypatch.setattr(Image.Image, 'load', unexpected_load)
    with pytest.raises(ValidationError):
        attach('image.png', original)


def test_attachment_rejects_animated_png():
    images = [Image.new('RGBA', (4, 4), color) for color in ('red', 'blue')]
    original = encode_image(images[0], 'PNG', save_all=True, append_images=images[1:])
    with pytest.raises(ValidationError):
        attach('image.png', original)


def test_attachment_caps_original_decoded_bytes(monkeypatch):
    from app import support_images

    original = encode_image(Image.new('RGB', (4, 4)), 'PNG')
    monkeypatch.setattr(support_images, 'MAX_IMAGE_BYTES', len(original) - 1)
    with pytest.raises(ValidationError, match='Attachment exceeds'):
        attach('image.png', original)


def test_attachment_caps_normalized_image_bytes(monkeypatch):
    from app import support_images

    pixels = bytes((index * 131 + index // 32 * 13) % 256 for index in range(32 * 32))
    source = Image.frombytes('L', (32, 32), pixels)
    original = encode_image(source, 'JPEG', quality=15)
    monkeypatch.setattr(support_images, 'MAX_IMAGE_BYTES', len(original))
    with pytest.raises(ValidationError, match='Normalized attachment exceeds'):
        attach('image.jpg', original)
