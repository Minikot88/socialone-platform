from __future__ import annotations
import argparse, hashlib, json, re, subprocess, sys
from pathlib import Path
from urllib.request import urlopen
import stat

ROOT=Path(__file__).resolve().parents[1]
def fail(message): raise SystemExit(message)
def unique(pairs):
    out={}
    for k,v in pairs:
        if k in out: fail('ambiguous_json_key')
        out[k]=v
    return out
def load(path):
    try: return json.loads(Path(path).read_text(encoding='utf-8'),object_pairs_hook=unique)
    except (OSError,UnicodeError,json.JSONDecodeError): fail('json_read_failed')
def digest(data): return hashlib.sha256(data).hexdigest()
def safe_file(relative):
    p=Path(relative)
    if p.is_absolute() or any(x in ('..','') for x in p.parts): fail('unsafe_evidence_path')
    target=ROOT/p
    cur=ROOT
    for part in p.parts:
        cur=cur/part
        try: metadata=cur.lstat()
        except OSError: fail('evidence_file_missing')
        if cur.is_symlink() or getattr(cur,'is_junction',lambda:False)() or (getattr(metadata,'st_file_attributes',0)&getattr(stat,'FILE_ATTRIBUTE_REPARSE_POINT',0)):
            fail('evidence_path_alias')
    if not target.is_file(): fail('evidence_file_missing')
    return target
def verify(args):
    cp=safe_file(args.candidate); cand=load(cp); claimed=cand.get('candidate_sha256')
    version=cand.get('candidate_id','').rsplit('-',1)[-1]
    report='reports/private/language-switcher-main-hotfix-20261213-r1/'
    expected_candidate=report+'candidate-'+version+'.json'
    expected_verdict=report+'a24-verdict-'+version+'.json'
    if args.candidate.replace('\\','/')!=expected_candidate or args.verdict.replace('\\','/')!=expected_verdict:
        fail('candidate_verdict_path_mismatch')
    launcher=safe_file('scripts/main-local.ps1').read_text(encoding='utf-8')
    candidate_refs=set(re.findall(r'candidate-r\d+\.json',launcher))
    verdict_refs=set(re.findall(r'a24-verdict-r\d+\.json',launcher))
    if candidate_refs!={'candidate-'+version+'.json'} or verdict_refs!={'a24-verdict-'+version+'.json'}:
        fail('launcher_candidate_binding_mismatch')
    core={k:v for k,v in cand.items() if k!='candidate_sha256'}
    actual=digest(json.dumps(core,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode('utf-8'))
    if claimed!=actual: fail('candidate_digest_mismatch')
    for p,h in cand.get('evidence_files',{}).items():
        if digest(safe_file(p).read_bytes())!=h: fail('candidate_evidence_digest_mismatch')
    overlay=safe_file('reports/private/language-switcher-main-hotfix-20261213-r1/compose.language-switcher.yaml').read_text('utf-8')
    for service in ('renderer','nginx'):
        tag=cand['images'][service]['tag']; actual_image=subprocess.check_output(['docker','image','inspect',tag,'--format','{{.Id}}'],text=True).strip()
        if actual_image!=cand['images'][service]['image']: fail('candidate_image_identity_mismatch')
        if not re.search(rf'(?m)^  {service}:\s*\n    image: {re.escape(tag)}$',overlay): fail('overlay_image_tag_mismatch')
    task=load(safe_file(args.task)); verdict=load(safe_file(args.verdict)); attempts=task['assurance']['review_attempts']
    if task['execution']['state']!='complete' or not task['assurance']['review']['accepted'] or not attempts: fail('protected_task_not_accepted')
    last=attempts[-1]
    if (last.get('attempt_id')!=args.attempt or last.get('candidate_sha256')!=claimed or last.get('outcome')!='accept' or
        verdict.get('attempt_id')!=args.attempt or verdict.get('candidate_sha256')!=claimed or verdict.get('verdict')!='accept'):
        fail('a24_acceptance_identity_mismatch')
    print(json.dumps({'status':'PASS','candidate_sha256':claimed,'evidence_files':len(cand['evidence_files']),'images':'renderer/nginx exact','attempt_id':args.attempt}))
def assets(args):
    manifest=load(safe_file(args.build_manifest)); selected={}
    if isinstance(manifest.get('files'),dict):
        for p,h in manifest['files'].items():
            rel=p.split('/dist-language-switcher-main-r1/',1)[-1]
            if rel.endswith(('.js','.css')): selected['/v4/'+rel]=h
    elif isinstance(manifest.get('nginx'),dict):
        for p,h in manifest['nginx'].get('payload',{}).items():
            if p.startswith('dist/') and p.endswith(('.js','.css')): selected['/v4/'+p.removeprefix('dist/')]=h
    else: fail('unsupported_build_manifest')
    if not selected: fail('no_static_assets_in_manifest')
    checked=0
    for route,expected in selected.items():
        with urlopen(args.origin+route,timeout=8) as response:
            body=response.read()
            if response.status!=200 or digest(body)!=expected: fail('served_asset_mismatch:'+route)
        checked+=1
    print(json.dumps({'status':'PASS','origin':args.origin,'javascript_css_assets':checked,'sha256_match':True}))
parser=argparse.ArgumentParser(); sub=parser.add_subparsers(dest='command',required=True)
p=sub.add_parser('verify'); p.add_argument('--candidate',required=True); p.add_argument('--task',required=True); p.add_argument('--verdict',required=True); p.add_argument('--attempt',required=True); p.set_defaults(func=verify)
p=sub.add_parser('assets'); p.add_argument('--origin',default='http://127.0.0.1:8000'); p.add_argument('--build-manifest',default='reports/private/language-switcher-main-hotfix-20261213-r1/build-artifact-manifest.json'); p.set_defaults(func=assets)
a=parser.parse_args(); a.func(a)
