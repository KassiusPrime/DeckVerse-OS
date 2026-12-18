#!/usr/bin/env python3
"""Compara guia textual com snapshot completo; sinais nominais ficam em quarentena.

Não infere identidade por prefixo, remove parênteses nem cria entidades. Itens que
não correspondem exatamente podem ser traduções, grupos ou versões agregadas.
"""
import argparse
import json
import re
import sys
from pathlib import Path
from assemble_snapshot import assemble
from audit_roster import norm


def segments(s):
    level=0;start=0;out=[]
    for i,c in enumerate(s):
        if c=='(':level+=1
        elif c==')':level=max(0,level-1)
        elif c==',' and level==0:
            out.append(s[start:i].strip());start=i+1
    out.append(s[start:].strip())
    return [re.sub(r'\s+',' ',x).strip(' .;') for x in out if x.strip(' .;\n')]


def compare(snapshot,guide,expected_count=4231,expected_collections=60):
    # REST exporter intentionally does not request entity_type; never infer it.
    if isinstance(snapshot,dict):
        if not isinstance(snapshot.get('cards'),list) or not isinstance(snapshot.get('collections'),list):raise ValueError('snapshot REST inválido')
        source=snapshot['cards']
        if {c.get('id') for c in snapshot['collections'] if isinstance(c,dict)} != {c.get('collection_id') for c in source if isinstance(c,dict)}:raise ValueError('coleções do snapshot e das cartas divergem')
    else:source=snapshot
    if not isinstance(source,list) or not all(isinstance(c,dict) and isinstance(c.get('id'),str) for c in source):raise ValueError('cards inválidas')
    source=sorted(({**c,'entity_type':c.get('entity_type') or 'unknown'} for c in source),key=lambda c:c['id'].encode('utf8'))
    cards=assemble([source],expected_count,expected_collections)
    sections=guide.get('collections') if isinstance(guide,dict) else None
    if not isinstance(sections,list) or len(sections)!=expected_collections:raise ValueError('guia não contém todas as coleções')
    section_ids=[s.get('collection_id') for s in sections]
    if len(set(section_ids))!=expected_collections or set(section_ids)!={r['collection_id'] for r in cards}:raise ValueError('IDs das coleções divergem entre guia e snapshot')
    index={}
    for c in cards:index.setdefault((c['collection_id'],norm(c['name'])),[]).append(c)
    reports=[]
    for section in sections:
        col=section['collection_id'];text=section.get('reference_text')
        if not isinstance(text,str) or '•' not in text:raise ValueError('seção sem referências')
        entries=[]
        for bullet in text.split('•')[1:]:
            if ':' not in bullet:continue
            label,content=bullet.split(':',1);label=' '.join(label.split())
            if len(label)>120:continue
            # One candidate per top-level comma; retained verbatim for review.
            for phrase in segments(content):
                matches=index.get((col,norm(phrase)),[])
                # An exact name is a candidate only, never an identity reconciliation.
                state='candidato_existente' if matches else 'nao_identificado_quarentena'
                entries.append({'grupo':label,'referencia':phrase,'status':state,'matches':[{'id':c['id'],'name':c['name'],'entity_type':c['entity_type'],'is_active':c['is_active']} for c in matches],'review_required':True})
        if not entries:raise ValueError('seção não pôde ser interpretada')
        reports.append({'collection_id':col,'entries':entries})
    return {'status':'comparacao_nominal_requer_revisao','cards':len(cards),'colecoes':len(reports),'observacoes':['Correspondência exata não prova identidade, tipo ou continuidade.','Sem correspondência não prova ausência: aliases, equipes, agrupamentos e nomes traduzidos exigem revisão.','Jujutsu Kaisen Modulo permanece em quarentena até evidência externa.'],'collections':reports}


def markdown(obj):
    lines=['# Comparação nominal de elenco — revisão obrigatória','',f"{obj['cards']} cartas; {obj['colecoes']} coleções.",'', 'Sinais nominais não comprovam identidade, continuidade nem cânone; referências sem correspondência ficam em quarentena, não são faltantes confirmados.','']
    for section in obj['collections']:
        lines.extend(['## '+section['collection_id'],''])
        for status,title in (('candidato_existente','Candidatos existentes'),('nao_identificado_quarentena','Não identificados / ambiguidades em quarentena')):
            lines.extend(['### '+title,''])
            entries=[x for x in section['entries'] if x['status']==status]
            if not entries: lines.append('- Nenhum sinal nesta categoria.')
            for entry in entries:
                ref=entry['referencia'].replace('\n',' ').replace('|','\\|')
                matches=', '.join(m['id'] for m in entry['matches'])
                lines.append('- **'+entry['grupo'].replace('\n',' ')+'**: '+ref+(' — '+matches if matches else ''))
            lines.append('')
    return '\n'.join(lines)+'\n'


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--snapshot',required=True,type=Path);p.add_argument('--guide',required=True,type=Path);p.add_argument('--output',required=True,type=Path);p.add_argument('--report',type=Path);a=p.parse_args()
    try:
        obj=compare(json.loads(a.snapshot.read_text()),json.loads(a.guide.read_text()))
        if a.report and (a.report.resolve()==a.output.resolve() or a.report.exists()):raise ValueError('relatório existe ou coincide com saída')
        with a.output.open('x',encoding='utf8') as f:json.dump(obj,f,ensure_ascii=False,indent=2);f.write('\n')
        if a.report:
            try:
                with a.report.open('x',encoding='utf8') as f:f.write(markdown(obj))
            except OSError:
                a.output.unlink();raise
        print(json.dumps({'cards':obj['cards'],'colecoes':obj['colecoes']}));return 0
    except (OSError,ValueError,TypeError,KeyError) as exc:print('Erro:',str(exc),file=sys.stderr);return 2
if __name__=='__main__':sys.exit(main())
