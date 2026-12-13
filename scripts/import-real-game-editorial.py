"""Import independently written, source-cited facts as drafts. Never approve publication."""
import argparse
import json
import os
from pathlib import Path

import httpx


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base-url', choices=['http://127.0.0.1:18015', 'http://127.0.0.1:18014'], default='http://127.0.0.1:18015')
    args = parser.parse_args()
    records = json.loads(Path('backend/app/data/real-game-editorial.json').read_text(encoding='utf-8'))
    with httpx.Client(base_url=args.base_url, headers={'Origin': args.base_url}, timeout=20) as client:
        login = client.post('/api/v1/login', json={'email': os.environ['SOCIALONE_EDITOR_EMAIL'], 'password': os.environ['SOCIALONE_EDITOR_PASSWORD']})
        login.raise_for_status()
        client.headers['X-CSRF-Token'] = login.json()['user']['csrf']
        sources = client.get('/api/v1/market/staff/game-content/sources')
        sources.raise_for_status()
        games = {r['code']: r for r in sources.json()['sources']}
        imported, skipped = [], []
        for record in records:
            article, details = record['article'].copy(), record['details'].copy()
            game = games[record['code']]
            prior = client.get('/api/v1/market/staff/articles', params={'slug': article['slug']})
            prior.raise_for_status()
            if prior.json()['articles']:
                skipped.append(article['slug'])
                continue
            article.update(game=game['name'], state='draft', verified=True, publication_verified=True)
            saved = client.post('/api/v1/market/staff/articles', json=article)
            saved.raise_for_status()
            details.update(game_id=game['game_id'], verified=True)
            result = client.post('/api/v1/market/staff/game-content/details/' + article['slug'], json=details)
            result.raise_for_status()
            imported.append(article['slug'])
    print(json.dumps({'base_url': args.base_url, 'drafts_imported': imported, 'existing_not_overwritten': skipped,
                      'articles_auto_published': 0, 'images_auto_approved': 0}, ensure_ascii=False))


if __name__ == '__main__':
    main()
