"""Stored real editorial drafts must satisfy the actual CMS import contracts."""
import json
from pathlib import Path

from app.api.v1.content import Article
from app.api.v1.game_content import Details
from app.game_content import registry, source_url


def test_editorial_definitions_are_importable_and_source_cited():
    known = {code: source for source in registry() for code in source['codes']}
    records = json.loads((Path(__file__).parents[1] / 'app/data/real-game-editorial.json').read_text(encoding='utf-8'))
    slugs = set()
    for record in records:
        article = Article.model_validate({**record['article'], 'game': record['code'], 'state': 'draft',
                                          'verified': True, 'publication_verified': True})
        Details.model_validate({**record['details'], 'game_id': 1, 'verified': True})
        assert article.slug not in slugs
        slugs.add(article.slug)
        assert source_url(article.source_url, set(known[record['code']]['allowed_hosts']))
