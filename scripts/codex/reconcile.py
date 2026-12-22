#!/usr/bin/env python3
"""Reconciliação local somente leitura; não gera conteúdo nem grava no banco."""
import argparse
import json
from pathlib import Path
from exclusive_file import install_exclusive
from inventory_legacy import extract
from audit_checkpoint import validate_entry


def reconcile(snapshot, candidates):
    collections, cards = snapshot['collections'], snapshot['cards']
    if not isinstance(collections, list) or not isinstance(cards, list) or not collections:
        raise ValueError('snapshot deve conter listas collections não vazia e cards')
    cols = {}
    for c in collections:
        if not isinstance(c, dict) or not isinstance(c.get('id'), str) or not c['id'] or c['id'] in cols or not isinstance(c.get('name'), str):
            raise ValueError('coleção inválida ou ID duplicado')
        cols[c['id']] = c
    matches, unmatched, pending, checkpoint = {}, [], {}, {}
    for candidate in candidates:
        key = candidate['collection_id']
        if key is None or key not in cols:
            unmatched.append({'name': candidate['name'], 'collection_id': key})
        elif key in matches:
            raise ValueError(f'candidato duplicado: {key}')
        else:
            matches[key] = candidate
    for key, col in cols.items():
        ident = 'collection:' + key
        source_text = col.get('synopsis')
        candidate = matches.get(key)
        # Do not replace a non-empty live text, even if it fails editorial checks.
        text = source_text if isinstance(source_text, str) and source_text.strip() else candidate['synopsis'] if candidate else None
        if text:
            entry = {'collection': key, 'filename': ident, 'name': col['name'], 'type': 'COVER', 'synopsis': text, 'chars': len(text), 'source': 'supabase' if text == source_text else 'legacy_2026-09-05'}
            checkpoint[ident] = entry
        pending[key] = {'name': col['name'], 'cover_absent': text is None, 'cover_alerts': validate_entry(ident, checkpoint[ident]) if text else [], 'cards_missing_synopsis': 0, 'cards_active_missing_synopsis': 0}
    ids = set()
    for card in cards:
        if not isinstance(card, dict) or not isinstance(card.get('id'), str) or not card['id'] or card['id'] in ids or card.get('collection_id') not in cols or 'synopsis' not in card or 'is_active' not in card:
            raise ValueError('carta inválida, duplicada ou coleção inexistente')
        ids.add(card['id'])
        if not isinstance(card['synopsis'], str) or not card['synopsis'].strip():
            row = pending[card['collection_id']]; row['cards_missing_synopsis'] += 1
            if card['is_active'] is True: row['cards_active_missing_synopsis'] += 1
    return {'checkpoint': checkpoint, 'unmatched_candidates': unmatched, 'per_collection': pending,
            'summary': {'collections': len(cols), 'candidates_matched': len(matches), 'candidates_unmatched': len(unmatched), 'covers_present': len(checkpoint), 'covers_absent': sum(x['cover_absent'] for x in pending.values()), 'covers_with_alerts': sum(bool(x['cover_alerts']) for x in pending.values()), 'cards_without_synopsis': sum(x['cards_missing_synopsis'] for x in pending.values())}}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--snapshot', required=True, type=Path); p.add_argument('--legacy', required=True, type=Path)
    p.add_argument('--output', type=Path, help='novo arquivo de relatório em quarentena')
    p.add_argument('--dry-run', action='store_true')
    args = p.parse_args()
    try:
        snapshot = json.loads(args.snapshot.read_text(encoding='utf-8-sig'))
        result = reconcile(snapshot, extract(args.legacy.read_text(encoding='utf-8-sig')))
        if args.output and not args.dry_run:
            # Explicit exclusive creation; inventory helper expects a list, so write safely here.
            import os, tempfile
            args.output.parent.mkdir(parents=True, exist_ok=True)
            fd, temp = tempfile.mkstemp(dir=args.output.parent, prefix='.reconcile-')
            try:
                with os.fdopen(fd, 'w', encoding='utf-8') as f:
                    json.dump(result, f, ensure_ascii=False, indent=2); f.flush(); os.fsync(f.fileno())
                install_exclusive(temp, args.output)
            finally: os.unlink(temp)
        print(json.dumps(result['summary'], ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError, TypeError) as e:
        p.exit(2, f'Erro: {e}\n')

if __name__ == '__main__': main()
