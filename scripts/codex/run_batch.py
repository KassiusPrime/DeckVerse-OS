#!/usr/bin/env python3
"""Lote local retomável: coleta fontes explícitas e gera rascunhos; nunca escreve banco."""
import argparse
import hashlib
import json
import sys
from pathlib import Path
from audit_checkpoint import audit_data,load_checkpoint,validate_entry
from collect_media_and_evidence import Fetcher,atomic,collect_one
from generate_drafts import generate
from export_snapshot import export_from_env,validate_snapshot

PRIORITY={'card:card_col_03_boys_7':0,'card:card_col_04_atla_1':1}

def eligible(j,data):
    old=data.get(j['key'])
    return not old or not old.get('synopsis') or old.get('editorial_status') in ('correcao_prioritaria_regeneracao','reescrita_diegetica_pendente') or old.get('reescrita_diegetica_pendente') is True

def select(items,data,collection,limit):
    if not isinstance(items,list) or not all(isinstance(j,dict) and isinstance(j.get('key'),str) and isinstance(j.get('collection'),str) and j.get('type') in ('COVER','CHARACTER','BOSS','ITEM','FORM') for j in items):raise ValueError('manifesto inválido')
    keys=[j['key'] for j in items]
    if len(set(keys))!=len(keys):raise ValueError('keys duplicadas')
    for j in items:
        old=data.get(j['key'])
        if old and (old.get('collection')!=j['collection'] or old.get('type')!=j['type']):raise ValueError('identidade conflita com checkpoint')
    _,errors=audit_data(data)
    pending=any(j['type']=='COVER' and eligible(j,data) for j in items) or any(v.get('type')=='COVER' and (k in errors or v.get('editorial_status') in ('correcao_prioritaria_regeneracao','correcao_prioritaria_revisao_pendente')) for k,v in data.items() if isinstance(v,dict))
    candidates=[j for j in items if (not collection or j['collection']==collection) and eligible(j,data) and (j['type']=='COVER' or not pending)]
    candidates.sort(key=lambda j:(j['type']!='COVER',PRIORITY.get(j['key'],2),j['collection'],j['key']))
    return candidates[:limit],pending


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--manifest',type=Path,required=True);p.add_argument('--checkpoint',type=Path,required=True);p.add_argument('--workdir',type=Path,required=True)
    p.add_argument('--export-snapshot',type=Path,help='exportar snapshot REST (requer --online; nunca sobrescreve)');p.add_argument('--collection');p.add_argument('--max-items',type=int,default=10);p.add_argument('--resume',action='store_true');p.add_argument('--dry-run',action='store_true');p.add_argument('--online',action='store_true');p.add_argument('--allow-host',action='append',default=[]);p.add_argument('--ttl',type=int,default=86400);p.add_argument('--rate',type=float,default=1)
    a=p.parse_args()
    try:
        if a.max_items<1 or a.ttl<0 or a.rate<0:raise ValueError('limites inválidos')
        manifest_raw=a.manifest.read_bytes();items=json.loads(manifest_raw);original=a.checkpoint.read_bytes();mh=hashlib.sha256(manifest_raw).hexdigest();ch=hashlib.sha256(original).hexdigest()
        state_path=a.workdir/'batch-state.json';output=a.workdir/'draft-checkpoint.json'
        if a.checkpoint.resolve()==output.resolve():raise ValueError('entrada não pode ser checkpoint de saída')
        if state_path.exists():
            if not a.resume:raise ValueError('use --resume para retomar')
            state=json.loads(state_path.read_text())
            if (state.get('manifest_sha256'),state.get('original_sha256'))!=(mh,ch):raise ValueError('manifesto ou checkpoint inicial alterado')
            data=load_checkpoint(output) if output.exists() else load_checkpoint(a.checkpoint)
        else:
            if output.exists():raise ValueError('checkpoint de saída sem estado; revisão manual necessária')
            state={'manifest_sha256':mh,'original_sha256':ch,'items':{}};data=load_checkpoint(a.checkpoint)
        jobs,pending=select(items,data,a.collection,a.max_items)
        print(json.dumps({'selecionados':[j['key'] for j in jobs],'capas_pendentes':pending,'dry_run':a.dry_run},ensure_ascii=False))
        if a.dry_run:
            if a.export_snapshot: print('Exportação REST planejada; não executada em dry-run.')
            return 0
        if a.export_snapshot:
            if not a.online:raise ValueError('exportação REST exige --online')
            if a.export_snapshot.exists():
                if not a.resume:raise ValueError('snapshot já existe; use --resume ou outro caminho')
                validate_snapshot(json.loads(a.export_snapshot.read_text(encoding='utf8')))
            else:export_from_env(a.export_snapshot)
        if not a.allow_host:raise ValueError('ao executar, informe hosts aprovados com --allow-host')
        a.workdir.mkdir(parents=True,exist_ok=True)
        if not state_path.exists():atomic(state_path,state)
        fetcher=Fetcher(a.workdir/'cache',{h.lower() for h in a.allow_host},a.ttl,a.rate,a.online)
        hashes={}
        for key,entry in state['items'].items():
            if entry.get('image_sha256') and entry.get('collection'):hashes[(entry['collection'],entry['image_sha256'])]=key
        failures=0
        for item in jobs:
            key=item['key']
            try:
                result=collect_one(item,fetcher,a.workdir,hashes)
                text,provider=generate(result['job'],data)
                entry={'collection':item['collection'],'filename':key,'name':item['name'],'type':item['type'],'synopsis':text,'chars':len(text),'source':'rascunho:'+provider,'evidence':result['job']['evidence'],'continuity_scope':item['continuity_scope'],'review_required':True,'editorial_status':'rascunho_revisao_pendente'}
                errs=validate_entry(key,entry);_,issues=audit_data({**data,key:entry});errs.extend(e for e in issues.get(key,[]) if 'duplicado' in e)
                if errs:raise ValueError('; '.join(errs))
                if key in data:entry['previous_entry']=data[key]
                data[key]=entry
                atomic(output,data)
                state['items'][key]={'status':'rascunho','collection':item['collection'],'image_sha256':result.get('image',{}).get('sha256'),'image':result.get('image')}
            except (ValueError,OSError) as exc:
                failures+=1;state['items'][key]={'status':'quarentena','reason':str(exc),'collection':item['collection']}
            atomic(state_path,state)
        return 1 if failures else 0
    except (ValueError,OSError,TypeError,KeyError) as exc: print('Erro:',str(exc),file=sys.stderr);return 2
if __name__=='__main__':sys.exit(main())
