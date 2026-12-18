#!/usr/bin/env python3
"""Compara snapshot local de cards com checklist editorial; não cria nem altera cartas.

Correspondência é apenas sinal por nome e nunca reconciliação canônica. Exige alias
exato normalizado dentro de ID completo da coleção; qualquer resultado é revisável.
"""
import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path


def norm(name):
    text=unicodedata.normalize('NFKD',name.casefold())
    text=''.join(c for c in text if not unicodedata.combining(c))
    return re.sub(r'[^\w]+',' ',text).strip()


def audit(cards, checks):
    if not isinstance(cards,list) or not isinstance(checks,list): raise ValueError('snapshot e checklist devem ser listas')
    index={}; seen=set()
    for c in cards:
        if not isinstance(c,dict) or not all(isinstance(c.get(k),str) and c[k].strip() for k in ('id','collection_id','name')) or c['id'] in seen: raise ValueError('snapshot inválido ou ID duplicado')
        seen.add(c['id']);index.setdefault((c['collection_id'],norm(c['name'])),[]).append(c)
    result=[]
    for check in checks:
        if not isinstance(check,dict) or not all(isinstance(check.get(k),str) and check[k].strip() for k in ('collection_id','name','continuity_scope','group')): raise ValueError('checklist inválido: exige collection_id, name, continuity_scope e group')
        aliases=check.get('aliases')
        if not isinstance(aliases,list) or not aliases or not all(isinstance(a,str) and a.strip() for a in aliases): raise ValueError('aliases não vazios obrigatórios')
        matched={c['id']:c for name in aliases for c in index.get((check['collection_id'],norm(name)),[])}
        result.append({**check,'status':'candidato_presente_revisar' if matched else 'nao_encontrado_por_alias_revisar','matches':[{'id':c['id'],'name':c['name'],'is_active':c.get('is_active')} for c in sorted(matched.values(),key=lambda x:x['id'])],'review_required':True})
    return result


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--cards',required=True,type=Path);p.add_argument('--checklist',required=True,type=Path);p.add_argument('--output',required=True,type=Path);p.add_argument('--dry-run',action='store_true');args=p.parse_args()
    try:
        result=audit(json.loads(args.cards.read_text()),json.loads(args.checklist.read_text()))
        if args.dry_run: print(json.dumps(result,ensure_ascii=False,indent=2))
        else:
            with args.output.open('x',encoding='utf8') as f: json.dump(result,f,ensure_ascii=False,indent=2);f.write('\n')
        return 0
    except (ValueError,OSError) as e: print(str(e),file=sys.stderr);return 2
if __name__=='__main__':sys.exit(main())
