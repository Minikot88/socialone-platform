"""Official-source metadata. Fetching, licensing and publication are separate steps."""
import hashlib
import json
import os
import re
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from defusedxml import ElementTree
from defusedxml.common import DefusedXmlException
from PIL import Image

ASSET_HOSTS = frozenset({'24term.in.th', 'cdn.24term.in.th', 'cmsassets.rgpub.io',
                         'images.blz-contentstack.com', 'bnetcmsus-a.akamaihd.net'})
try:
    BANGKOK = ZoneInfo('Asia/Bangkok')
except ZoneInfoNotFoundError:
    # Minimal containers may omit IANA data. Current Bangkok schedules use UTC+07:00.
    BANGKOK = timezone(timedelta(hours=7), 'Asia/Bangkok')


def source_url(value, hosts):
    try:
        parsed = urlsplit(str(value))
        query = parse_qs(parsed.query,strict_parsing=True,keep_blank_values=True) if parsed.query else {}
        public_query = all(key in {'id','lang','locale','page','format'} and len(values)==1
                           and re.fullmatch(r'[A-Za-z0-9_.-]{1,128}',values[0]) for key,values in query.items())
        return (parsed.scheme == 'https' and parsed.hostname in hosts
                and not parsed.username and not parsed.password and parsed.port in (None, 443)
                and public_query and not parsed.fragment and '\\' not in str(value))
    except (ValueError, TypeError):
        return False


def asset_url(value):
    return source_url(value, ASSET_HOSTS)


def _local_media_url(value):
    """Accept only generated upload IDs on the same application's media route."""
    return isinstance(value, str) and bool(re.fullmatch(
        r'/api/v1/media/[0-9a-f]{32}\.(?:png|jpg)', value, re.ASCII))


def local_media_health(value):
    """Validate a generated local media route against its persistent bytes."""
    if not _local_media_url(value):
        return None
    root = Path(os.environ.get('SOCIALONE_MEDIA_DIR', Path(__file__).resolve().parents[2] / 'data' / 'media')).resolve()
    filename = value.rsplit('/', 1)[1]
    path = root / filename
    try:
        if path.is_symlink() or path.resolve().parent != root or not path.is_file():
            return None, ''
        expected = 'PNG' if filename.endswith('.png') else 'JPEG'
        with path.open('rb') as source:
            with Image.open(source, formats=[expected]) as image:
                if image.format != expected or getattr(image, 'n_frames', 1) != 1:
                    return None, ''
                image.verify()
        return 200, 'image/png' if expected == 'PNG' else 'image/jpeg'
    except (OSError, EOFError, SyntaxError, ValueError, Image.DecompressionBombError):
        return None, ''


def manual_reference(value):
    """A pending editorial reference is stored, never fetched or approved."""
    try:
        host = urlsplit(value).hostname or ''
        return bool(re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}',host)
                    and not host.endswith(('.local','.internal','.test','.invalid','.example'))
                    and source_url(value,{host}))
    except ValueError:
        return False


def asset_usage_allowed(entity, scope):
    return scope == 'commercial' or (entity == 'article' and scope == 'editorial')


def asset_publishable(row, now=None):
    now = now or datetime.now(timezone.utc)
    checked = row.get('rights_checked_at')
    expiry = row.get('rights_expires_at')
    health = row.get('health_checked_at')
    if isinstance(health, str):
        try:
            health = datetime.fromisoformat(health.replace('Z', '+00:00'))
        except ValueError:
            return False
    for name, value in [('checked', checked), ('expiry', expiry)]:
        if isinstance(value, str):
            try:
                value = datetime.fromisoformat(value.replace('Z', '+00:00'))
            except ValueError:
                return False
            if name == 'checked':
                checked = value
            else:
                expiry = value
    try:
        return bool((asset_url(row.get('url')) or _local_media_url(row.get('url')))
                    and row.get('owner_name', '').strip()
                    and row.get('provenance') in ('official', 'owner')
                    and asset_usage_allowed(row.get('entity'), row.get('usage_scope'))
                    and source_url(row.get('rights_url'), {urlsplit(str(row.get('rights_url'))).hostname})
                    and len(row.get('license_note', '').strip()) >= 10
                    and checked and checked <= now and (not expiry or expiry > now)
                    and row.get('http_status') == 200 and str(row.get('media_type', '')).startswith('image/')
                    and health and 0 <= (now-health).total_seconds() <= 604800)
    except (TypeError, ValueError):
        return False


def availability(verified, start, end, now=None):
    now = now or datetime.now(timezone.utc)
    if not verified or start is None:
        return 'unverified'
    if isinstance(end, datetime) and end <= now:
        return 'ended'
    today = now.astimezone(BANGKOK).date()
    if isinstance(end, date) and not isinstance(end, datetime) and end < today:
        return 'ended'
    if isinstance(start, datetime):
        upcoming = start > now
    else:
        upcoming = start > today
    return 'upcoming' if upcoming else 'available'


def registry():
    return json.loads((Path(__file__).parent / 'data' / 'official-game-sources.json').read_text(encoding='utf-8'))


def parse_feed(raw, hosts):
    # stdlib XML never receives DTDs, entity declarations or unbounded input.
    if len(raw) > 1_048_576:
        raise ValueError('Unsafe or oversized feed')
    try:
        root = ElementTree.fromstring(raw,forbid_dtd=True,forbid_entities=True,forbid_external=True)
    except (ElementTree.ParseError, DefusedXmlException):
        raise ValueError('Invalid feed') from None
    if root.tag not in ('rss', '{http://www.w3.org/2005/Atom}feed'):
        raise ValueError('Expected RSS or Atom')
    rows, seen = [], set()
    for item in list(root.iter('item')) + list(root.iter('{http://www.w3.org/2005/Atom}entry')):
        fields = {child.tag.rsplit('}', 1)[-1]: child for child in item}
        title = (fields['title'].text or '').strip() if 'title' in fields else ''
        link = fields.get('link')
        url = (link.get('href') or link.text or '').strip() if link is not None else ''
        key = hashlib.sha256(url.encode()).hexdigest()
        if not title or len(title) > 250 or len(url) > 2000 or not source_url(url, hosts) or key in seen:
            continue
        published = None
        for field in ('pubDate', 'published', 'updated'):
            if field not in fields:
                continue
            value = fields[field].text or ''
            try:
                published = (parsedate_to_datetime(value) if field == 'pubDate'
                             else datetime.fromisoformat(value.replace('Z', '+00:00')))
                if published.tzinfo is None:
                    published = None
            except (ValueError, TypeError, OverflowError):
                published = None
            if published:
                break
        if published is None:
            continue
        seen.add(key)
        rows.append({'external_key': key, 'title': title, 'url': url,
                     'published_at': published.astimezone(timezone.utc).isoformat()})
        if len(rows) == 100:
            break
    return rows
