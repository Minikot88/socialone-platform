"""Validate and re-encode the PNG and JPEG files accepted by support tickets."""
from base64 import b64decode, b64encode
from io import BytesIO

from PIL import Image, ImageOps

MAX_IMAGE_BYTES = 1_048_576
MAX_BASE64_LENGTH = 4 * ((MAX_IMAGE_BYTES + 2) // 3)
MAX_IMAGE_EDGE = 4096
MAX_IMAGE_PIXELS = 8_388_608

IMAGE_FORMATS = {'png': 'PNG', 'jpg': 'JPEG', 'jpeg': 'JPEG'}
IMAGE_END_MARKERS = {'PNG': b'\x00\x00\x00\x00IEND\xaeB\x60\x82', 'JPEG': b'\xff\xd9'}


def normalize_support_image(name: str, value: str) -> str:
    try:
        raw = b64decode(value, validate=True)
    except ValueError:
        raise ValueError('Invalid base64 attachment') from None
    if len(raw) > MAX_IMAGE_BYTES:
        raise ValueError('Attachment exceeds 1 MiB')

    image_format = IMAGE_FORMATS.get(name.rpartition('.')[2].lower())
    if image_format is None or not raw.endswith(IMAGE_END_MARKERS[image_format]):
        raise ValueError('Only complete PNG and JPEG attachments are accepted')

    output = BytesIO()
    try:
        with Image.open(BytesIO(raw), formats=[image_format]) as image:
            if image.format != image_format:
                raise ValueError('Image format does not match the filename')
            width, height = image.size
            if max(width, height) > MAX_IMAGE_EDGE or width * height > MAX_IMAGE_PIXELS:
                raise ValueError('Image exceeds the permitted dimensions')
            if getattr(image, 'n_frames', 1) != 1:
                raise ValueError('Only single-frame images are accepted')
            image.verify()

        # Pillow requires reopening after verify() before decoding the pixels.
        with Image.open(BytesIO(raw), formats=[image_format]) as image:
            image.load()
            ImageOps.exif_transpose(image, in_place=True)
            # PNG color-key transparency is needed to preserve the displayed pixels.
            transparency = image.info.get('transparency')
            image.info.clear()
            if image_format == 'PNG' and transparency is not None:
                image.info['transparency'] = transparency
            options = {'quality': 95, 'subsampling': 0} if image_format == 'JPEG' else {}
            image.save(output, format=image_format, **options)
    except (OSError, EOFError, SyntaxError, ValueError, Image.DecompressionBombError):
        raise ValueError('Invalid or unsupported PNG or JPEG attachment') from None

    if output.tell() > MAX_IMAGE_BYTES:
        raise ValueError('Normalized attachment exceeds 1 MiB')
    return b64encode(output.getvalue()).decode('ascii')
