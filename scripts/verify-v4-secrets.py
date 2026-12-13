"""Local exact-provider-key checks. Secret values never leave memory or enter output."""
import json
import subprocess
from pathlib import Path


def docker(*args):
    return subprocess.run(['docker', *args], capture_output=True, check=True).stdout


def main():
    files = [Path('apikey-24term.md'), Path('aptkey-24Social.md')]
    keys = [p.read_bytes().strip() for p in files]
    assert all(keys) and keys[0] != keys[1]
    for ignore in ('.gitignore', '.dockerignore'):
        lines = Path(ignore).read_text(encoding='utf-8').splitlines()
        assert all(p.name in lines for p in files), 'Provider key file exclusion missing'
    targets = [p for folder in ('backend/app','backend/migrations','frontend/src','frontend/dist','frontend/dist-server','infrastructure','scripts')
               for p in Path(folder).rglob('*') if p.is_file() and p.suffix != '.pyc']
    targets += [p for pattern in ('*.py','compose.yaml','frontend/ssr-server.mjs','data/international-*.log','reports/private/international-*.json') for p in Path('.').glob(pattern) if p.is_file()]
    assert not any(key in p.read_bytes() for p in targets for key in keys), 'Provider secret detected in candidate artifacts'
    containers = ['socialone-v4-test-' + name + '-1' for name in ('backend','worker','scheduler','renderer','nginx')]
    for name in containers:
        result = json.loads(docker('inspect', name))[0]
        assert not any(key in json.dumps(result['Config']['Env']).encode() for key in keys), 'Provider key in environment'
        mounts = result['Mounts']
        if name.endswith(('backend-1','worker-1')):
            for destination, source in zip(('/run/secrets/term24_key','/run/secrets/social24_key'), files):
                mount = next(m for m in mounts if m['Destination'] == destination)
                assert mount['RW'] is False and mount['Source'].replace('\\','/').endswith('/' + source.name)
        if name.endswith(('renderer-1','nginx-1')):
            assert not any('/run/secrets/' in m['Destination'] for m in mounts)
    result = {'exact_provider_keys': 2, 'files_checked': len(targets), 'leaks': 0, 'separate_readonly_mounts': True,
              'keys_in_environment': False, 'renderer_provider_secrets': False, 'git_history': 'NOT_PRESENT_NOT_SCANNED',
              'scope': 'Candidate source/build and international evidence artifacts, not every file on host'}
    Path('reports/private/international-secrets.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(result))


if __name__ == '__main__':
    main()
