#!/usr/bin/env python3
"""Snapshot REST somente leitura para arquivo novo; credenciais apenas no ambiente.

Páginas são requisições independentes, não um snapshot transacional. O RLS da
chave usada pode ocultar registros; compare com contagens de uma fonte autorizada.
"""
import argparse
import json
import os
import re
import sys
import tempfile
import urllib.error
import urllib.request
from urllib.parse import urlsplit
from pathlib import Path
from exclusive_file import install_exclusive

PAGE_SIZE=1000
TABLES={'cards':'id,collection_id,name,is_active,synopsis,entity_type','collections':'id,name,synopsis,is_active','card_forms':'id,card_id,name,is_active,synopsis'}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None

def base_url(value):
    try:u=urlsplit(value)
    except ValueError:raise ValueError('SUPABASE_URL inválida') from None
    if u.scheme!='https' or not u.hostname or u.username or u.password or u.path not in ('','/') or u.query or u.fragment or u.port not in (None,443):raise ValueError('SUPABASE_URL deve ser origem HTTPS sem credenciais')
    return value.rstrip('/')

def read_table(url,key,table,opener=None,page_size=PAGE_SIZE):
    if table not in TABLES or not key or page_size<1:raise ValueError('parâmetros inválidos')
    opener=opener or urllib.request.build_opener(NoRedirect)
    endpoint=base_url(url)+'/rest/v1/'+table+'?select='+TABLES[table]+'&order=id.asc'
    records=[];total=None;seen=set();start=0
    while True:
        headers={'apikey':key,'Authorization':'Bearer '+key,'Range-Unit':'items','Range':f'{start}-{start+page_size-1}','Prefer':'count=exact','Accept':'application/json'}
        req=urllib.request.Request(endpoint,headers=headers,method='GET')
        try:
            with opener.open(req,timeout=30) as r:
                header=r.headers.get('Content-Range','');body=r.read();status=r.status
        except (urllib.error.URLError,TimeoutError,OSError):raise ValueError(f'falha ao ler {table} via REST') from None
        if status not in (200,206):raise ValueError(f'{table}: resposta HTTP inválida')
        match=re.fullmatch(r'(\d+)-(\d+)/(\d+)',header.strip())
        empty=re.fullmatch(r'\*/0',header.strip())
        try:page=json.loads(body)
        except (ValueError,TypeError):raise ValueError(f'{table}: JSON inválido') from None
        if not isinstance(page,list):raise ValueError(f'{table}: lista esperada')
        if empty and not page and start==0:return []
        if not match:raise ValueError(f'{table}: Content-Range sem total exato')
        first,last,count=map(int,match.groups())
        if total is None:total=count
        if count!=total or first!=start or last<first or last>=total or last-first+1!=len(page) or len(page)>page_size:raise ValueError(f'{table}: paginação ou total inconsistente')
        for row in page:
            if not isinstance(row,dict) or any(k not in row for k in TABLES[table].split(',')) or not isinstance(row['id'],str) or not row['id'] or row['id'] in seen:raise ValueError(f'{table}: registro inválido ou ID duplicado')
            if not isinstance(row['name'],str) or not row['name']:raise ValueError(f'{table}: nome inválido')
            if table=='cards' and (not isinstance(row['collection_id'],str) or not row['collection_id'] or type(row['is_active']) is not bool):raise ValueError('cards: dados inválidos')
            if type(row['is_active']) is not bool:raise ValueError(f'{table}: is_active inválido')
            if row['synopsis'] is not None and not isinstance(row['synopsis'],str):raise ValueError(f'{table}: synopsis inválida')
            if table=='cards' and row['entity_type'] is not None and not isinstance(row['entity_type'],str):raise ValueError('cards: entity_type inválido')
            if table=='card_forms' and (not isinstance(row['card_id'],str) or not row['card_id']):raise ValueError('card_forms: card_id inválido')
            seen.add(row['id']);records.append(row)
        start=last+1
        if start==total:break
    if len(records)!=total:raise ValueError(f'{table}: contagem divergente')
    return records

def build_snapshot(url,key,opener=None,page_size=PAGE_SIZE):
    cards=read_table(url,key,'cards',opener,page_size); collections=read_table(url,key,'collections',opener,page_size)
    forms=read_table(url,key,'card_forms',opener,page_size)
    ids={c['id'] for c in collections}
    if any(c['collection_id'] not in ids for c in cards):raise ValueError('cards referenciam coleções invisíveis ou inexistentes')
    card_ids={c['id'] for c in cards}
    if any(f['card_id'] not in card_ids for f in forms):raise ValueError('card_forms referenciam cartas invisíveis ou inexistentes')
    return {'metadata':{'cards':len(cards),'collections':len(collections),'card_forms':len(forms),'consistency':'páginas REST independentes; verificar RLS e alterações concorrentes'},'cards':cards,'collections':collections,'card_forms':forms}

def validate_snapshot(snapshot):
    if not isinstance(snapshot,dict) or not isinstance(snapshot.get('cards'),list) or not isinstance(snapshot.get('collections'),list) or not isinstance(snapshot.get('metadata'),dict):raise ValueError('snapshot inválido')
    cards=snapshot['cards'];collections=snapshot['collections'];meta=snapshot['metadata'];forms=snapshot.get('card_forms')
    if not isinstance(forms,list) or meta.get('card_forms')!=len(forms):raise ValueError('formas ou contagem inválidas')
    if meta.get('cards')!=len(cards) or meta.get('collections')!=len(collections):raise ValueError('contagens do snapshot inválidas')
    for table,rows in (('cards',cards),('collections',collections),('card_forms',forms)):
        if any(not isinstance(r,dict) or any(k not in r for k in TABLES[table].split(',')) or not isinstance(r.get('id'),str) or not r['id'] for r in rows):raise ValueError('registros do snapshot inválidos')
        if len({r['id'] for r in rows})!=len(rows):raise ValueError('IDs duplicados no snapshot')
    collection_ids={x['id'] for x in collections}; card_ids={x['id'] for x in cards}
    if any(r['collection_id'] not in collection_ids for r in cards):raise ValueError('coleção ausente do snapshot')
    if any(r['card_id'] not in card_ids for r in forms):raise ValueError('carta ausente do snapshot')
    return snapshot

def save_exclusive(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(dir=path.parent,prefix='.snapshot-')
    try:
        with os.fdopen(fd,'w',encoding='utf8') as f:json.dump(value,f,ensure_ascii=False,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
        install_exclusive(tmp,path)  # exclusive; fallback may expose partial output on crash
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def export_from_env(path,opener=None):
    url=os.environ.get('SUPABASE_URL','');key=os.environ.get('SUPABASE_KEY','')
    if not url or not key:raise ValueError('SUPABASE_URL e SUPABASE_KEY são obrigatórias no ambiente')
    snapshot=validate_snapshot(build_snapshot(url,key,opener));save_exclusive(path,snapshot);return snapshot

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
    try:
        if a.output.exists():raise ValueError('saída já existe')
        snapshot=export_from_env(a.output);print(json.dumps(snapshot['metadata'],ensure_ascii=False));return 0
    except (OSError,ValueError) as e:print('Erro:',str(e),file=sys.stderr);return 2
if __name__=='__main__':sys.exit(main())
