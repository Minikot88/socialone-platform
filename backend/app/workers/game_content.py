"""Bounded official-feed ingestion into an editorial queue; never auto-publish."""
import hashlib
import json
from datetime import datetime, timedelta, timezone

import httpx
from sqlalchemy import text

import term24
from app.game_content import (
    asset_url,
    local_media_health,
    parse_feed,
    registry,
    source_url,
)


def sync_image_metadata(db):
    rows = db.execute(text("SELECT id,code,name,image_url FROM game_products WHERE source='live' AND available=1")).mappings().all()
    sources = {code: row for row in registry() for code in row['codes']}
    imported = 0
    for game in rows:
        if term24.image_url(game['image_url']):
            db.execute(text("""INSERT INTO media_assets(entity,reference,role,url,alt,source_url,provenance)
                VALUES('game',:ref,'cover',:url,:alt,'https://24term.in.th/developer','official')
                ON CONFLICT(entity,reference,role,url) DO NOTHING"""),
                {'ref': str(game['id']), 'url': game['image_url'], 'alt': game['name']})
            imported += 1
        source = sources.get(game['code'], {'official_url':'','news_url':''})
        if source is not None:
            db.execute(text("""INSERT INTO game_content_sources(game_id,official_url,news_url)
                VALUES(:id,:official,:news) ON CONFLICT(game_id) DO UPDATE SET official_url=excluded.official_url,
                    news_url=CASE WHEN game_content_sources.updated_by IS NULL AND game_content_sources.mode='manual'
                        THEN excluded.news_url ELSE game_content_sources.news_url END"""),
                {'id': game['id'], 'official': source['official_url'], 'news': source['news_url']})
    expired = db.execute(text("""UPDATE media_assets SET status='disabled',updated=now()
        WHERE status='approved' AND rights_expires_at<=now()""")).rowcount
    db.execute(text("""INSERT INTO game_content_syncs(kind,outcome,item_count)
        VALUES('image_metadata','ok',:count)"""), {'count': imported})
    return {'live_games': len(rows), 'image_metadata': imported, 'expired_rights_disabled': expired,
            'assets_auto_approved': 0}


def fetch_feed(url, headers):
    with httpx.Client(timeout=httpx.Timeout(12, connect=4), follow_redirects=False, trust_env=False) as client:
        with client.stream('GET', url, headers={'User-Agent': 'SocialOne-OfficialFeed/1.0', **headers}) as response:
            raw = bytearray()
            if response.status_code == 200:
                if response.headers.get('content-type', '').split(';')[0] not in (
                    'application/rss+xml', 'application/atom+xml', 'application/xml', 'text/xml',
                ):
                    raise ValueError('Unexpected feed content type')
                for chunk in response.iter_bytes():
                    raw.extend(chunk)
                    if len(raw) > 1_048_576:
                        raise ValueError('Feed exceeds metadata limit')
            return response.status_code, dict(response.headers), bytes(raw)


def check_asset_health(db, asset_id=None):
    if not db.scalar(text("SELECT pg_try_advisory_xact_lock(hashtext('socialone:asset-health'))")):
        return 0
    rows = db.execute(text('''SELECT id,url FROM media_assets WHERE status<>'disabled'
        AND ((CAST(:id AS bigint) IS NOT NULL AND id=:id AND
              (health_checked_at IS NULL OR health_checked_at<now()-interval '1 minute')) OR
             (:id IS NULL AND (health_checked_at IS NULL OR health_checked_at<now()-interval '1 day')))
        ORDER BY health_checked_at NULLS FIRST,id LIMIT 5 FOR UPDATE SKIP LOCKED'''), {'id': asset_id}).mappings().all()
    seen = set()
    for row in rows:
        if row['url'] in seen:
            continue
        seen.add(row['url'])
        status, media_type = None, ''
        local_health = local_media_health(row['url'])
        if local_health is not None:
            status, media_type = local_health
        elif asset_url(row['url']):
            try:
                with httpx.Client(timeout=4,follow_redirects=False,trust_env=False) as client:
                    response = client.head(row['url'])
                    status, media_type = response.status_code, response.headers.get('content-type','').split(';')[0]
            except httpx.HTTPError:
                pass
        db.execute(text('''UPDATE media_assets SET http_status=:status,media_type=:type,health_checked_at=now(),
            status=CASE WHEN status='approved' AND (:status IS DISTINCT FROM 200 OR :type NOT LIKE 'image/%')
                THEN 'disabled' ELSE status END WHERE url=:url'''),
            {'status': status,'type': media_type,'url': row['url']})
    if rows:
        db.execute(text("INSERT INTO game_content_syncs(kind,outcome,item_count) VALUES('image_health','checked',:count)"), {'count':len(seen)})
    return len(seen)


def sync_due_source(db, game_id=None, fetch=fetch_feed):
    row = db.execute(text("""SELECT s.*,g.code FROM game_content_sources s
        JOIN game_products g ON g.id=s.game_id WHERE g.available=1 AND g.source='live'
        AND ((CAST(:id AS bigint) IS NOT NULL AND game_id=CAST(:id AS bigint))
            OR (CAST(:id AS bigint) IS NULL AND enabled AND next_run_at<=now()))
        ORDER BY next_run_at,game_id LIMIT 1 FOR UPDATE OF s SKIP LOCKED"""), {'id': game_id}).mappings().first()
    if not row:
        return {'outcome': 'not_due', 'items': 0}
    row = dict(row)
    now = datetime.now(timezone.utc)
    if game_id is not None and row['last_attempt_at'] and now-row['last_attempt_at'] < timedelta(minutes=1):
        db.execute(text("INSERT INTO game_content_syncs(game_id,kind,outcome) VALUES(:id,'official_feed','cooldown')"), {'id':row['game_id']})
        return {'outcome':'cooldown','items':0}
    next_run = now + timedelta(minutes=row['interval_minutes'])
    outcome, count, extra = 'manual_review', 0, {}
    known = next((s for s in registry() if row['code'] in s['codes']), None)
    hosts = set(known['allowed_hosts']) if known else set()
    if row['mode'] != 'manual':
        outcome = 'access_not_verified'
        if row['enabled'] and row['checked_at'] and len(row['access_note'].strip()) >= 10 and source_url(row['news_url'], hosts):
            try:
                headers = {}
                if row['etag']:
                    headers['If-None-Match'] = row['etag']
                if row['last_modified']:
                    headers['If-Modified-Since'] = row['last_modified']
                status, response_headers, raw = fetch(row['news_url'], headers)
                if status == 304:
                    outcome = 'not_modified'
                elif status == 200:
                    items = parse_feed(raw, hosts)
                    for item in items:
                        digest = hashlib.sha256(json.dumps(item, sort_keys=True).encode()).hexdigest()
                        db.execute(text("""INSERT INTO game_content_queue(game_id,external_key,title,url,published_at,fingerprint)
                            VALUES(:id,:external_key,:title,:url,:published_at,:digest)
                            ON CONFLICT(game_id,external_key) DO UPDATE SET title=excluded.title,url=excluded.url,
                                published_at=excluded.published_at,last_seen_at=now(),fingerprint=excluded.fingerprint,
                                article_slug=CASE WHEN game_content_queue.fingerprint=excluded.fingerprint THEN game_content_queue.article_slug END,
                                reviewed_by=CASE WHEN game_content_queue.fingerprint=excluded.fingerprint THEN game_content_queue.reviewed_by END,
                                reviewed_at=CASE WHEN game_content_queue.fingerprint=excluded.fingerprint THEN game_content_queue.reviewed_at END,
                                state=CASE WHEN game_content_queue.fingerprint=excluded.fingerprint THEN game_content_queue.state ELSE 'pending' END"""),
                            {**item, 'id': row['game_id'], 'digest': digest})
                    count, outcome = len(items), 'ok'
                    extra = {'etag': response_headers.get('etag'), 'modified': response_headers.get('last-modified')}
                else:
                    outcome = 'rate_limited' if status == 429 else f'http_{status}'
                    if status == 429:
                        delay = response_headers.get('retry-after', '')
                        try:
                            from email.utils import parsedate_to_datetime
                            seconds = int(delay) if delay.isdigit() else (parsedate_to_datetime(delay) - now).total_seconds()
                            next_run = max(next_run, now + timedelta(seconds=min(604800, max(0, seconds))))
                        except (ValueError, TypeError, OverflowError):
                            pass
            except (httpx.HTTPError, ValueError):
                outcome = 'read_failed'
    db.execute(text("""UPDATE game_content_sources SET last_attempt_at=:now,next_run_at=:next,health=:outcome,
        last_success_at=CASE WHEN :outcome IN ('ok','not_modified') THEN :now ELSE last_success_at END,
        etag=CASE WHEN :outcome='ok' THEN :etag ELSE etag END,
        last_modified=CASE WHEN :outcome='ok' THEN :modified ELSE last_modified END WHERE game_id=:id"""),
        {'id': row['game_id'], 'now': now, 'next': next_run, 'outcome': outcome,
         'etag': extra.get('etag'), 'modified': extra.get('modified')})
    db.execute(text("""INSERT INTO game_content_syncs(game_id,kind,outcome,item_count)
        VALUES(:id,'official_feed',:outcome,:count)"""), {'id': row['game_id'], 'outcome': outcome, 'count': count})
    return {'outcome': outcome, 'items': count}


def register_tasks(celery):
    from app.database.connection import build_engine

    @celery.task(name='socialone.game_image_metadata')
    def image_metadata():
        engine = build_engine()
        try:
            with engine.begin() as db:
                sync_image_metadata(db)
        finally:
            engine.dispose()

    @celery.task(name='socialone.official_game_content')
    def official_game_content(game_id=None):
        engine = build_engine()
        try:
            with engine.begin() as db:
                sync_due_source(db, game_id)
        finally:
            engine.dispose()

    @celery.task(name='socialone.game_asset_health')
    def game_asset_health(asset_id=None):
        engine = build_engine()
        try:
            with engine.begin() as db:
                check_asset_health(db, asset_id)
        finally:
            engine.dispose()

    celery.conf.beat_schedule.update({
        'game-image-metadata': {'task': 'socialone.game_image_metadata', 'schedule': 3600},
        'official-game-content': {'task': 'socialone.official_game_content', 'schedule': 60},
        'game-asset-health': {'task': 'socialone.game_asset_health', 'schedule': 60},
    })
