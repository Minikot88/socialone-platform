"""Bind local evidence to runtime source, verification source and running image IDs."""
import hashlib
import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    paths = {p for root in ('backend/app','backend/migrations','frontend/src','infrastructure','database/scripts','web','scripts')
             for p in Path(root).rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.suffix != '.pyc'}
    paths.update(Path(p) for p in ('.dockerignore','.gitignore','server.py','socialone.py','game_topup.py','term24.py','access.py',
                                  'provider_payload.py','provider_sync.py','compose.yaml','backend/pyproject.toml','backend/uv.lock',
                                  'backend/alembic.ini','frontend/package.json','frontend/pnpm-lock.yaml','frontend/pnpm-workspace.yaml',
                                  'frontend/components.json','frontend/index.html','frontend/vite.config.ts','frontend/tsconfig.json','frontend/ssr-server.mjs'))
    files = {p.as_posix(): sha(p) for p in sorted(paths)}
    old = json.loads(Path('reports/private/redesign-candidate.json').read_text(encoding='utf-8'))
    master = sha(Path('SOCIALONE_MASTER_V4.md'))
    assert master == old['master_sha256'], 'Canonical Master changed; reconcile before claiming preservation'
    verification = {p.as_posix(): sha(p) for root in ('backend/tests','frontend/tests','tests') for p in Path(root).rglob('*')
                    if p.is_file() and p.suffix in ('.py','.ts','.js','.bru')}
    images = {}
    for name in ('backend','nginx','renderer','postgres','redis'):
        image_id = subprocess.run(['docker','inspect','--format','{{.Image}}','socialone-v4-test-'+name+'-1'],
                                  capture_output=True, check=True, text=True).stdout.strip()
        images[name] = image_id
    result = {'recorded_at': datetime.now(timezone.utc).isoformat(), 'url': 'http://127.0.0.1:18014/v4/',
              'revision': '0008_international', 'master_sha256': master, 'source_sha256': hashlib.sha256(json.dumps(files,sort_keys=True).encode()).hexdigest(),
              'files': files, 'verification_files': verification, 'images': images,
              'changed_from_previous_manifest': [p for p in files if p in old['files'] and old['files'][p] != files[p]],
              'new_to_manifest': [p for p in files if p not in old['files']],
              'comparison_note': 'Manifest scope grew; new_to_manifest is not an actual Git-added file count. No Git metadata.'}
    Path('reports/private/international-candidate.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({key: result[key] for key in ('source_sha256','master_sha256','images')}))
    print(json.dumps({'runtime_files': len(files), 'verification_files': len(verification), 'changed_from_previous_manifest': len(result['changed_from_previous_manifest']), 'new_to_manifest': len(result['new_to_manifest'])}))


if __name__ == '__main__':
    main()
