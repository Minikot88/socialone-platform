"""Single HEAD per distinct supplied 24term image URL. No image download or approval."""
import csv
import json
import time
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlsplit

import httpx


def main():
    catalog = json.loads(Path('reports/private/real-game-live-catalog.json').read_text(encoding='utf-8-sig'))['catalog']
    checked = {}
    with httpx.Client(timeout=8, follow_redirects=False) as client:
        for game in catalog:
            url = game['image']
            if url in checked:
                continue
            parsed = urlsplit(url)
            if parsed.scheme != 'https' or parsed.netloc not in ('24term.in.th', 'cdn.24term.in.th') or parsed.query:
                checked[url] = {'http_status': 'not_allowed', 'content_type': ''}
                continue
            try:
                response = client.head(url)
                checked[url] = {'http_status': response.status_code, 'content_type': response.headers.get('content-type', '')}
            except httpx.HTTPError:
                checked[url] = {'http_status': 'read_failed', 'content_type': ''}
            print(f'Checked metadata {len(checked)}', flush=True)
            time.sleep(1.1)
    now = datetime.now(UTC).isoformat()
    rows = [dict(code=g['code'], game=g['name'], image_url=g['image'], **checked[g['image']],
                 permission='UNCONFIRMED', verified_pixels=False, checked_at=now) for g in catalog]
    with Path('reports/private/real-game-image-health.csv').open('w', encoding='utf-8-sig', newline='') as output:
        writer = csv.DictWriter(output, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    print(json.dumps({'games': len(rows), 'distinct_urls_checked': len(checked),
                      'http_200': sum(r['http_status'] == 200 for r in rows),
                      'images_downloaded': 0, 'permissions_approved': 0}))


if __name__ == '__main__':
    main()
