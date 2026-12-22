#!/usr/bin/env python3
"""Audita o checkpoint legado sem alterá-lo: python audit_checkpoint.py caminho.json."""
import argparse
from collections import defaultdict
from difflib import SequenceMatcher
import json
import re
import sys
import unicodedata
from pathlib import Path

LIMITS = {'COVER': (300, 400), 'BOSS': (280, 300), 'CHARACTER': (220, 260), 'ITEM': (200, 240), 'FORM': (180, 210)}
STATS = re.compile(r'\b(?:atk|def|hp|raridade)\b|\b(?:ataque|defesa|pontos? de (?:vida|poder))\s*[:=+\-]?\s*\d+\b', re.I)
METALANGUAGE = re.compile(r'\b(?:coleç(?:ão|ões)|colec(?:ao|oes)|catálogos?|catalogos?|cartas?|deckverse|continuidade\s+editorial|importaç(?:ão|ões)|importac(?:ao|oes)|selos?)\b', re.I)
TEMPLATES = re.compile(r'presença viva|ocupa o tabuleiro|instante de ruptura', re.I)


def validate_entry(key, entry):
    errors = []
    if not isinstance(entry, dict):
        return ['registro deve ser objeto']
    for field in ('collection', 'filename', 'name', 'type', 'synopsis'):
        if not isinstance(entry.get(field), str) or not entry[field].strip():
            errors.append(f'{field}: string não vazia obrigatória')
    if entry.get('filename') != key:
        errors.append('filename não corresponde à chave')
    kind, text = entry.get('type'), entry.get('synopsis')
    if kind not in LIMITS:
        errors.append('type desconhecido')
    if isinstance(text, str) and text.strip():
        if text != text.strip() or text != unicodedata.normalize('NFC', text):
            errors.append('sinopse deve estar aparada e normalizada em NFC')
        if kind in LIMITS and not LIMITS[kind][0] <= len(text) <= LIMITS[kind][1]:
            errors.append(f'tamanho {len(text)} fora de {LIMITS[kind]}')
        if not re.search(r'[.!?][\"\'”’»)]*$', text.rstrip()):
            errors.append('possível truncamento: ausência de pontuação final')
        if re.search(r'\b(?:e|ou|de|do|da|dos|das|em|com|para|que)\s*[.!?]$', text, re.I):
            errors.append('possível frase cortada antes da pontuação final')
        if METALANGUAGE.search(text):
            errors.append('metalinguagem proibida: ' + ', '.join(sorted({m.group(0).lower() for m in METALANGUAGE.finditer(text)})))
        if STATS.search(text):
            errors.append('possível menção a atributos: requer revisão editorial')
        if TEMPLATES.search(text):
            errors.append('possível template genérico')
        if 'chars' in entry and (type(entry['chars']) is not int or entry['chars'] != len(text)):
            errors.append('chars não corresponde ao texto')
    return errors


def audit_data(data):
    if not isinstance(data, dict):
        raise ValueError('checkpoint deve ser objeto indexado por filename')
    failures = {key: errors for key, value in data.items() if (errors := validate_entry(key, value))}
    # Identical normalized text and high character similarity are review signals, not proof.
    texts = {k: re.sub(r'\s+', ' ', unicodedata.normalize('NFC', v['synopsis']).strip().casefold())
             for k, v in data.items() if isinstance(v, dict) and isinstance(v.get('synopsis'), str) and v['synopsis'].strip()}
    exact, index, pairs = defaultdict(list), defaultdict(list), set()
    for key, text in texts.items():
        exact[text].append(key)
        # Shared word trigrams limit expensive comparisons for a full catalogue.
        words = re.findall(r'\w+', text)
        for tri in set(zip(words, words[1:], words[2:])):
            for other in index[tri]:
                pairs.add(tuple(sorted((key, other))))
            index[tri].append(key)
    for group in exact.values():
        if len(group) > 1:
            for key in group:
                failures.setdefault(key, []).append('texto duplicado: ' + ', '.join(x for x in group if x != key))
    for a, b in sorted(pairs):
        left, right = texts[a], texts[b]
        if left == right or min(len(left), len(right)) < 80 or min(len(left), len(right)) / max(len(left), len(right)) < .85:
            continue
        score = SequenceMatcher(None, left, right, autojunk=False).ratio()
        if score >= .90:
            failures.setdefault(a, []).append(f'texto quase duplicado de {b} ({score:.2f})')
            failures.setdefault(b, []).append(f'texto quase duplicado de {a} ({score:.2f})')
    return len(data), failures


def detailed_audit(data):
    """Classificação local; uma entrada sem aprovação explícita nunca é concluída."""
    total, failures = audit_data(data)
    items = {}
    for key, entry in data.items():
        errors = failures.get(key, [])
        missing = not isinstance(entry, dict) or not isinstance(entry.get('synopsis'), str) or not entry['synopsis'].strip()
        approved = isinstance(entry, dict) and entry.get('review_required') is False
        pending = isinstance(entry, dict) and entry.get('review_required') is True
        items[key] = {
            'technical_alerts': errors,
            'empty_synopsis': missing,
            'draft_awaiting_approval': not missing and pending,
            'approval_status_unknown': not missing and not approved and not pending,
            'owner_decision_required': not missing and not approved,
            'completed_within_text_scope': not missing and approved and not errors,
        }
    return {'total': total, 'items_with_technical_alerts': len(failures), 'items': items,
            'scope': 'Validação textual local; não verifica imagem, cânone ou publicação.'}


def load_checkpoint(path):
    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError(f'chave JSON duplicada: {key}')
            result[key] = value
        return result
    data = json.loads(path.read_text(encoding='utf-8-sig'), object_pairs_hook=unique)
    if not isinstance(data, dict):
        raise ValueError('checkpoint deve ser objeto indexado por filename')
    return data


def audit(path):
    return audit_data(load_checkpoint(path))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('checkpoint', type=Path)
    parser.add_argument('--detailed', action='store_true', help='classificar alertas, textos vazios e aprovação por item')
    args = parser.parse_args()
    try:
        data = load_checkpoint(args.checkpoint)
        total, failures = audit_data(data)
    except (OSError, ValueError) as exc:
        print(f'Erro: {exc}', file=sys.stderr)
        return 2
    report = detailed_audit(data) if args.detailed else {'total': total, 'itens_com_alertas': len(failures), 'falhas': failures}
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 1 if failures else 0

if __name__ == '__main__':
    sys.exit(main())
