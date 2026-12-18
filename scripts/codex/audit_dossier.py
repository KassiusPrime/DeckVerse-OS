#!/usr/bin/env python3
"""Validação local e conservadora de dossiês v1; não acessa banco nem rede."""
import argparse
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

AXES = ('combat_tactics', 'strategic_vision', 'erudition_science', 'management_influence', 'ingenuity')
PROFILES = {
    'CHARACTER': ('classification', 'lineage', 'power_origin', 'abilities', 'chronicle', 'background_training', 'intellect_matrix'),
    'BOSS': ('classification', 'lineage', 'power_origin', 'abilities', 'chronicle', 'background_training', 'intellect_matrix'),
    'FORM': ('base_card_id', 'transformation_trigger_cost', 'abilities_delta', 'chronicle_impact'),
    'ITEM': ('artifact_origin', 'canonical_bearers', 'properties_and_effects', 'restrictions_or_costs'),
}
PLACEHOLDER = re.compile(r'^(?:desconhecid[oa]s?|n\s*/\s*a|tbd|unknown|não informado|nao informado|a definir|none|null|[-?]+)$', re.I)


def audit(record):
    errors=[]
    if not isinstance(record,dict): return ['registro deve ser objeto']
    for key in ('card_id','continuity_scope'):
        if not isinstance(record.get(key),str) or not record[key].strip() or PLACEHOLDER.fullmatch(record[key].strip()): errors.append(f'{key} inválido')
    if record.get('schema_version') != '1.0.0': errors.append('schema_version deve ser 1.0.0')
    if type(record.get('spoiler_level')) is not int or record['spoiler_level'] not in (0,1,2): errors.append('spoiler_level inválido')
    if type(record.get('review_required')) is not bool: errors.append('review_required deve ser booleano')
    if not isinstance(record.get('editorial_status'),str) or not record['editorial_status'].strip(): errors.append('editorial_status inválido')
    evidence=record.get('evidence')
    if not isinstance(evidence,list) or not evidence: errors.append('evidence deve ser lista não vazia')
    else:
        for ev in evidence:
            if not isinstance(ev,dict): errors.append('evidence inválida'); continue
            u=ev.get('url'); url=urlsplit(u) if isinstance(u,str) else None
            if not url or url.scheme!='https' or not url.hostname or url.username or url.password or any(c.isspace() for c in u): errors.append('evidence requer URL HTTPS válida')
            if not isinstance(ev.get('excerpt'),str) or not ev['excerpt'].strip(): errors.append('evidence requer excerpt')
    data=record.get('data'); kind=record.get('entity_kind')
    if kind not in PROFILES: errors.append('entity_kind inválido')
    if not isinstance(data,dict): return errors+['data deve ser objeto']
    if kind in PROFILES:
        for field in PROFILES[kind]:
            if field not in data: errors.append(f'data.{field} obrigatório; use null se desconhecido')
        if kind=='ITEM':
            for f in ('lineage','background_training','intellect_matrix'):
                if f in data: errors.append(f'data.{f} proibido para ITEM')
        if kind=='FORM' and (not isinstance(data.get('base_card_id'),str) or not data['base_card_id'].strip()): errors.append('FORM exige base_card_id')
        if kind in ('CHARACTER','BOSS'):
            matrix=data.get('intellect_matrix')
            if not isinstance(matrix,dict) or set(matrix)!=set(AXES): errors.append('intellect_matrix exige os cinco eixos exatos')
            else:
                for axis in AXES:
                    val=matrix[axis]
                    if val is None: continue
                    if not isinstance(val,dict) or set(val)!={'score','rationale'} or type(val.get('score')) is not int or not 0<=val['score']<=100 or not isinstance(val.get('rationale'),str) or not 20<=len(val['rationale'].strip())<=140:
                        errors.append(f'intellect_matrix.{axis} inválido')
    def scan(value,path):
        if isinstance(value,str) and PLACEHOLDER.fullmatch(value.strip()): errors.append(f'{path}: placeholder proibido; use null')
        elif isinstance(value,dict):
            for k,v in value.items(): scan(v,f'{path}.{k}')
        elif isinstance(value,list):
            for i,v in enumerate(value): scan(v,f'{path}[{i}]')
    scan(data,'data')
    return errors


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('file',type=Path); args=p.parse_args()
    try:
        records=json.loads(args.file.read_text(encoding='utf8'))
        if not isinstance(records,list): raise ValueError('esperada lista de dossiês')
        result={str(i):e for i,r in enumerate(records) if (e:=audit(r))}
        print(json.dumps({'total':len(records),'falhas':result},ensure_ascii=False,indent=2)); return 1 if result else 0
    except (OSError,ValueError) as exc: print(str(exc),file=sys.stderr);return 2
if __name__=='__main__':sys.exit(main())
