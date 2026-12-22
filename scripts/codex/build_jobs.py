#!/usr/bin/env python3
"""Prepara jobs locais, sem rede ou publicação. Um hash não substitui CAS no banco."""
import argparse, hashlib, json, os, sys, tempfile
from datetime import datetime, timezone
from pathlib import Path
from exclusive_file import install_exclusive
from urllib.parse import urlsplit

TYPES={'COVER','CHARACTER','BOSS','ITEM','FORM'}
def content_hash(text):
    if text is not None and not isinstance(text,str): raise ValueError('origem deve ser string ou null')
    # Preserve distinction between NULL and empty string.
    raw=json.dumps(text,ensure_ascii=False,separators=(',',':')).encode('utf8')
    return hashlib.sha256(raw).hexdigest()

def build(snapshot, proposals):
    if not isinstance(snapshot,dict) or not isinstance(proposals,list):raise ValueError('entrada inválida')
    jobs=[]; seen=set()
    for p in proposals:
        if not isinstance(p,dict):raise ValueError('proposta inválida')
        key=p.get('key'); kind=p.get('type'); evidence=p.get('evidence'); operation=p.get('operation')
        if not isinstance(key,str) or not key.strip() or key in seen or key not in snapshot:raise ValueError('ID ausente, duplicado ou não encontrado no snapshot')
        seen.add(key)
        if kind not in TYPES or operation not in ('generate','rewrite'):raise ValueError('tipo ou operação inválidos')
        if not isinstance(evidence,list) or not evidence:raise ValueError('evidência obrigatória')
        for source in evidence:
            if not isinstance(source,dict) or not isinstance(source.get('url'),str) or not isinstance(source.get('excerpt'),str) or not source['excerpt'].strip():raise ValueError('fonte incompleta')
            u=urlsplit(source['url'])
            if u.scheme!='https' or not u.hostname or u.username or u.password:raise ValueError('URL de evidência inválida')
        before=snapshot[key]
        digest=content_hash(before)
        supplied=p.get('expected_source_sha256',digest)
        if supplied!=digest:raise ValueError('hash de origem divergente: possível edição manual')
        if operation=='generate' and before not in (None,''):raise ValueError('texto já existente: requer correção explícita')
        deps=p.get('dependencies',[])
        if not isinstance(deps,list) or any(not isinstance(x,str) or not x for x in deps):raise ValueError('dependências inválidas')
        jobs.append({'key':key,'type':kind,'operation':operation,'evidence':evidence,'dependencies':deps,'status':'PENDING','created_at':datetime.now(timezone.utc).isoformat(),'source_sha256':digest,'source_value':before,'review_required':True})
    return sorted(jobs,key=lambda x:x['type']!='COVER')

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--snapshot',type=Path,required=True,help='objeto ID -> sinopse de origem ou null');p.add_argument('--proposals',type=Path,required=True);p.add_argument('--output',type=Path);p.add_argument('--dry-run',action='store_true');a=p.parse_args()
    try:
        jobs=build(json.loads(a.snapshot.read_text(encoding='utf8')),json.loads(a.proposals.read_text(encoding='utf8')))
        if a.dry_run: print(json.dumps(jobs,ensure_ascii=False,indent=2));return 0
        if a.output is None:raise ValueError('--output obrigatório sem --dry-run')
        a.output.parent.mkdir(parents=True,exist_ok=True);fd,tmp=tempfile.mkstemp(dir=a.output.parent,prefix='.jobs-')
        try:
            with os.fdopen(fd,'w',encoding='utf8') as f:json.dump(jobs,f,ensure_ascii=False,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
            install_exclusive(tmp,a.output)
        finally:os.unlink(tmp)
        print(f'{len(jobs)} jobs locais; nenhuma publicação');return 0
    except (OSError,ValueError,TypeError) as e:print('Erro:',e,file=sys.stderr);return 2
if __name__=='__main__':sys.exit(main())
