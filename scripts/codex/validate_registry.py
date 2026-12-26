#!/usr/bin/env python3
"""Valida registro de quarentena; não verifica fontes nem acessa banco."""
import argparse,json,re,sys
from urllib.parse import urlsplit
from pathlib import Path

def validate(data):
    if not isinstance(data,dict) or not isinstance(data.get('collections'),list) or not isinstance(data.get('publishers'),list):raise ValueError('listas obrigatórias')
    pubs=set(); cols=set(); universe=set(); eras=set(); pending=0
    for p in data['publishers']:
        if not isinstance(p,dict) or not isinstance(p.get('id'),str) or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',p['id']) or p['id'] in pubs:raise ValueError('editora inválida ou duplicada')
        pubs.add(p['id'])
    for c in data['collections']:
        if not isinstance(c,dict) or not re.fullmatch(r'COL-\d{2}-[A-Z0-9]+',c.get('collection_id','')) or c['collection_id'] in cols:raise ValueError('coleção inválida ou duplicada')
        cols.add(c['collection_id'])
        if not isinstance(c.get('name'),str) or not c['name'] or c.get('status') not in ('NOT_AUDITED','IN_PROGRESS','BLOCKED','PARTIAL','COMPLETE'):raise ValueError('nome/status inválido')
        for k in ('publisher_ids','universes','eras','evidence'):
            if not isinstance(c.get(k),list):raise ValueError('lista ausente: '+k)
        if any(p not in pubs for p in c['publisher_ids']):raise ValueError('editora não registrada')
        for kind,seen in [('universes',universe),('eras',eras)]:
            for item in c[kind]:
                if not isinstance(item,dict) or not isinstance(item.get('code'),str) or not item['code'] or item['code'] in seen:raise ValueError('código inválido ou duplicado')
                seen.add(item['code'])
        for e in c['evidence']:
            if not isinstance(e,dict) or not isinstance(e.get('url'),str) or urlsplit(e['url']).scheme!='https' or not urlsplit(e['url']).hostname or not isinstance(e.get('excerpt'),str) or not e['excerpt'].strip():raise ValueError('evidência inválida')
        if c['status']=='COMPLETE' and (not c['publisher_ids'] or not c['universes'] or not c['evidence']):raise ValueError('completude sem evidências ou vínculo')
        if c['status']!='COMPLETE':pending+=1
    links=data.get('collection_publishers',[])
    if not isinstance(links,list):raise ValueError('collection_publishers inválido')
    seen_links=set()
    for link in links:
        if not isinstance(link,dict) or link.get('collection_id') not in cols or link.get('publisher_id') not in pubs or not isinstance(link.get('role'),str) or not link['role']:
            raise ValueError('vínculo editorial inválido')
        key=(link['collection_id'],link['publisher_id'],link['role'])
        if key in seen_links:raise ValueError('vínculo editorial duplicado')
        seen_links.add(key)
    return {'collections':len(cols),'publishers':len(pubs),'universes':len(universe),'eras':len(eras),'pending':pending,'source_verification':'not_performed'}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('registry',type=Path);a=p.parse_args()
    try: print(json.dumps(validate(json.loads(a.registry.read_text(encoding='utf8')))));return 0
    except (ValueError,OSError,TypeError) as e:print('Erro:',e,file=sys.stderr);return 2
if __name__=='__main__':sys.exit(main())
