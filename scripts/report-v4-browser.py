"""Build a private, offline gallery from actual browser receipts."""
import html
import json
from pathlib import Path


def main():
    folder = Path('reports/private/international-browser')
    locale = json.loads((folder / 'screens.json').read_text(encoding='utf-8'))
    routes = json.loads((folder / 'results.json').read_text(encoding='utf-8'))
    admin = json.loads((folder / 'admin-panels.json').read_text(encoding='utf-8'))
    groups = [('14 locale previews', locale['screens']), ('Customer / Admin / public routes', routes), ('Admin workspaces', admin)]
    output = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SocialOne local browser evidence</title><style>body{font:16px system-ui;margin:2rem;background:#f0f5fc;color:#142c50}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1rem}figure{margin:0;background:white;padding:1rem}img{max-width:100%;height:280px;object-fit:contain;object-position:top}a{color:#174ab9}</style><h1>SocialOne Local browser evidence</h1><p>Automated checks and screenshots. This gallery does not certify full translation or WCAG conformance.</p>'
    total = 0
    for title, rows in groups:
        output += '<h2>' + html.escape(title) + '</h2><section>'
        for row in rows:
            label = ' · '.join(str(row[k]) for k in ('role','locale','route','panel','theme','width') if k in row)
            image = html.escape(row['screenshot'], quote=True)
            output += f'<figure><a href="{image}"><img loading="lazy" src="{image}" alt="{html.escape(label, quote=True)}"></a><figcaption>{html.escape(label)}</figcaption></figure>'
            total += 1
        output += '</section>'
    (folder / 'index.html').write_text(output + '</html>', encoding='utf-8')
    print(json.dumps({'screenshots': total, 'receipt_groups': len(groups), 'private_offline_gallery': True}))


if __name__ == '__main__':
    main()
