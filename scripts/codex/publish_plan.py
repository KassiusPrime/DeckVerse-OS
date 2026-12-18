#!/usr/bin/env python3
"""Plano local e inerte, apenas UPDATE de synopsis; nunca conecta ao banco.

Entrada é lista de {table,id,before,after,expected_md5,review_required}.
expected_md5 deve ser null quando before é SQL NULL. Nenhuma instrução é executada.
"""
import argparse
import difflib
import hashlib
import json
import sys
from pathlib import Path

TABLES={'cards','collections'}

def literal(value):
    if value is None:return 'NULL'
    if not isinstance(value,str) or '\x00' in value:raise ValueError('valor SQL inválido')
    # E-string avoids dependence on standard_conforming_strings.
    return "E'"+value.replace('\\','\\\\').replace("'","''")+"'"

def build(items):
    if not isinstance(items,list):raise ValueError('esperada lista')
    text=['# PLANO INERTE: NÃO EXECUTAR SEM REVISÃO, BACKUP E APROVAÇÃO','']; sql=['-- PLANO DE REVISÃO. NÃO EXECUTADO. SEM INSERT.','BEGIN;']; count=0; seen=set(); skipped=0
    for i,item in enumerate(items):
        if not isinstance(item,dict):raise ValueError(f'item {i} inválido')
        if item.get('review_required') is not False: skipped+=1;continue
        table=item.get('table');id_=item.get('id');before=item.get('before');after=item.get('after');digest=item.get('expected_md5')
        if table not in TABLES or not isinstance(id_,str) or not id_.strip() or (before is not None and not isinstance(before,str)) or not isinstance(after,str) or not after.strip():raise ValueError(f'item {i}: campos inválidos')
        if (table,id_) in seen:raise ValueError('ID duplicado no plano')
        seen.add((table,id_))
        expected=None if before is None else hashlib.md5(before.encode('utf8')).hexdigest()
        if digest!=expected:raise ValueError(f'item {i}: MD5 não corresponde ao snapshot')
        qid=literal(id_);old=literal(before);new=literal(after)
        cond='synopsis IS NULL' if before is None else f"md5(synopsis) = {literal(digest)} AND synopsis IS NOT DISTINCT FROM {old}"
        sql.append(f'UPDATE public.{table} SET synopsis = {new} WHERE id = {qid} AND {cond} AND synopsis IS DISTINCT FROM {new};')
        diff=list(difflib.unified_diff(('' if before is None else before).splitlines(),after.splitlines(),fromfile='antes',tofile='depois',lineterm=''))
        text+=['## '+table+' / '+id_, '```diff',*diff,'```',''];count+=1
    sql+=['-- Conferir contagens e conflitos antes de qualquer execução manual.', 'ROLLBACK; -- Substituição somente após aprovação e backup verificado.']
    text.append(f'Aprovados no plano: {count}; ignorados por falta de aprovação explícita: {skipped}.')
    return '\n'.join(text)+'\n','\n'.join(sql)+'\n'

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--input',type=Path,required=True);p.add_argument('--report',type=Path,required=True);p.add_argument('--sql',type=Path,required=True);p.add_argument('--dry-run',action='store_true',help='compatibilidade: operação é sempre dry-run');a=p.parse_args()
    try:
        if len({a.input.resolve(),a.report.resolve(),a.sql.resolve()})!=3:raise ValueError('arquivos devem ser distintos')
        report,sql=build(json.loads(a.input.read_text(encoding='utf8')))
        if a.report.exists() or a.sql.exists():raise ValueError('saída existente; escolha nomes novos')
        with a.report.open('x',encoding='utf8') as f:f.write(report)
        try:
            with a.sql.open('x',encoding='utf8') as f:f.write(sql)
        except OSError:
            a.report.unlink();raise
        return 0
    except (OSError,ValueError) as e: print('Erro:',e,file=sys.stderr);return 2
if __name__=='__main__':sys.exit(main())
