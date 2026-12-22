#!/usr/bin/env python3
"""Inventário não destrutivo das sinopses editoriais do Markdown de 05/09.

Isto NÃO identifica cartas no banco nem produz checkpoint pronto para publicação.
"""
import argparse
import collections
import json
import os
import re
import sys
import tempfile
from pathlib import Path
from exclusive_file import install_exclusive


def extract(text):
    rows = []
    for section in re.split(r'(?m)^## ', text)[1:]:
        name = section.splitlines()[0].strip()
        synopsis = re.search(r'(?m)^\*\*Sinopse nova\*\*\s*\n\s*([^\n]+)', section)
        if not synopsis:
            continue
        ident = re.search(r'(?m)^- \*\*ID no banco:\*\*\s*`([^`]+)`', section)
        status = re.search(r'(?m)^- \*\*Status:\*\*\s*(.+)$', section)
        content = synopsis.group(1).strip()
        rows.append({'name': name, 'collection_id': ident.group(1) if ident else None,
                     'status_documental': status.group(1).strip() if status else None,
                     'synopsis': content, 'chars': len(content),
                     'length_cover_valid': 300 <= len(content) <= 400,
                     'review_required': True})
    if not rows:
        raise ValueError('nenhuma sinopse encontrada; formato incorreto ou documento incompleto')
    ids = [row['collection_id'] for row in rows if row['collection_id']]
    if len(ids) != len(set(ids)):
        raise ValueError('IDs de coleção duplicados no documento: requer revisão manual')
    return rows


def summary(rows):
    return {'sinopses_documentais': len(rows),
            'com_id_de_colecao': sum(bool(r['collection_id']) for r in rows),
            'sem_id_de_colecao': sum(not r['collection_id'] for r in rows),
            'na_faixa_cover': sum(r['length_cover_valid'] for r in rows),
            'fora_da_faixa_cover': sum(not r['length_cover_valid'] for r in rows),
            'status_documentais': dict(collections.Counter(r['status_documental'] or 'não informado' for r in rows))}


def save_new(path, rows):
    # Exclusive creation avoids overwriting either a checkpoint or a previous extraction.
    # Hard-link when available; fallback is exclusive but not crash-atomic.
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary = tempfile.mkstemp(dir=path.parent, prefix='.inventory-', suffix='.tmp')
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            json.dump({'summary': summary(rows), 'candidates': rows}, f, ensure_ascii=False, indent=2)
            f.write('\n'); f.flush(); os.fsync(f.fileno())
        install_exclusive(temporary, path)
    finally:
        os.unlink(temporary)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('markdown', type=Path)
    parser.add_argument('--output', type=Path, help='arquivo NOVO para candidatos em quarentena; não é checkpoint')
    parser.add_argument('--dry-run', action='store_true', help='somente exibe contagens, sem gravar')
    args = parser.parse_args()
    try:
        rows = extract(args.markdown.read_text(encoding='utf-8-sig'))
        if args.output and not args.dry_run:
            save_new(args.output, rows)
        print(json.dumps(summary(rows), ensure_ascii=False, indent=2))
    except (OSError, ValueError) as exc:
        print(f'Erro: {exc}', file=sys.stderr)
        return 2
    return 0

if __name__ == '__main__':
    sys.exit(main())
