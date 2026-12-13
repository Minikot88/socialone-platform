"""Count resource coverage; never equate extracted keys with whole-site translation."""
import json
import re
from pathlib import Path


def main():
    root = Path('frontend/src')
    manifest = json.loads((root / 'locales/manifest.json').read_text(encoding='utf-8'))
    modules = {p.stem: json.loads(p.read_text(encoding='utf-8')) for p in (root / 'locales/th').glob('*.json')}
    reference = {f'{module}.{key}' for module, keys in modules.items() for key in keys}
    rows = []
    for locale in manifest:
        values = {f'{p.stem}.{key}': value for p in (root / 'locales' / locale['code']).glob('*.json')
                  for key, value in json.loads(p.read_text(encoding='utf-8')).items()}
        translated = {key for key in reference if isinstance(values.get(key), str) and values[key].strip()}
        rows.append({'locale': locale['code'], 'review': locale['review'], 'translated_keys': len(translated),
                     'reference_keys': len(reference), 'resource_percent': round(100 * len(translated) / len(reference), 2),
                     'missing_keys': sorted(reference - translated)})
    # An honest extraction backlog indicator, not a semantic translation detector.
    candidates = [str(p).replace('\\', '/') for p in root.rglob('*.vue') if re.search(r'[\u0E00-\u0E7F]', p.read_text(encoding='utf-8'))]
    result = {'scope': 'Registered top-level resource keys only; whole-site/business-content coverage NOT VERIFIED',
              'locales': rows, 'components_with_thai_source_candidates': candidates,
              'whole_site_translation': 'INCOMPLETE', 'whole_site_percent': None}
    output = Path('reports/private/international-i18n-coverage.json')
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'locales': len(rows), 'reference_keys': len(reference), 'resource_coverage': {r['locale']: r['resource_percent'] for r in rows},
                      'thai_source_component_candidates': len(candidates), 'whole_site_translation': result['whole_site_translation']}))


if __name__ == '__main__':
    main()
