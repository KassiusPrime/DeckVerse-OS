#!/usr/bin/env python3
"""Consolida páginas JSON exportadas de SELECT ordenado; sem rede ou escrita remota.

Cada arquivo é uma lista de registros ou um objeto com chave rows. A ordem é
verificada, não completada por suposição; snapshots paginados independentes não
são transacionais e devem ser comparados com contagens/versão no servidor.
"""
import argparse
import json
import sys
from pathlib import Path

FIELDS=('id','collection_id','name','is_active','entity_type')

def assemble(pages, expected_count, expected_collections):
    result=[];seen=set();last=None
    for page in pages:
        if not isinstance(page,list):raise ValueError('página deve ser lista')
        if not page:raise ValueError('página vazia intermediária não permitida')
        for row in page:
            if not isinstance(row,dict) or not all(k in row for k in FIELDS) or not all(isinstance(row[k],str) and row[k].strip() for k in ('id','collection_id','name','entity_type')) or type(row['is_active']) is not bool:raise ValueError('registro inválido ou incompleto')
            if row['id'] in seen:raise ValueError('ID duplicado')
            # Check exact stable byte ordering only if the exported query uses COLLATE "C".
            if last is not None and row['id'].encode('utf-8')<=last.encode('utf-8'):raise ValueError('ordem inconsistente; exportar com ORDER BY id COLLATE "C"')
            last=row['id'];seen.add(last);result.append({k:row[k] for k in FIELDS})
    if len(result)!=expected_count:raise ValueError(f'snapshot incompleto: {len(result)} de {expected_count}')
    if len({r['collection_id'] for r in result})!=expected_collections:raise ValueError('quantidade de coleções divergente')
    return result

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('pages',nargs='+',type=Path);p.add_argument('--output',required=True,type=Path);p.add_argument('--expected-count',type=int,default=4231);p.add_argument('--expected-collections',type=int,default=60);a=p.parse_args()
    try:
        pages=[]
        for path in a.pages:
            obj=json.loads(path.read_text(encoding='utf8'));pages.append(obj.get('rows') if isinstance(obj,dict) else obj)
        result=assemble(pages,a.expected_count,a.expected_collections)
        with a.output.open('x',encoding='utf8') as f:json.dump(result,f,ensure_ascii=False,indent=2);f.write('\n')
        print(json.dumps({'cards':len(result),'colecoes':len({r['collection_id'] for r in result})}));return 0
    except (OSError,ValueError) as exc:print('Erro:',exc,file=sys.stderr);return 2
if __name__=='__main__':sys.exit(main())
