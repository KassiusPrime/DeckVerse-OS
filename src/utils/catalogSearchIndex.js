const normalize = (value = '') =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s/-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const TEAM_ALIASES = [
  { id: 'team-avengers', label: 'Vingadores', terms: ['vingadores', 'avengers', 'vingador', 'avenger', 'herois mais poderosos'] },
  { id: 'team-young-avengers', label: 'Jovens Vingadores', terms: ['jovens vingadores', 'young avengers', 'jovem vingador'] },
  { id: 'team-xmen', label: 'X-Men', terms: ['x-men', 'x men', 'xmen', 'mutantes', 'krakoa', 'novos mutantes', 'x-force', 'x force'] },
  { id: 'team-brotherhood', label: 'Irmandade de Mutantes', terms: ['irmandade', 'irmandade mutante', 'irmandade de mutantes', 'brotherhood', 'brotherhood of mutants'] },
  { id: 'team-f4', label: 'Quarteto Fantástico', terms: ['quarteto fantastico', 'fantastic four', 'ff', 'fundacao futuro', 'future foundation'] },
  { id: 'team-akatsuki', label: 'Akatsuki', terms: ['akatsuki', 'nukenin'] },
  { id: 'team-uchiha', label: 'Clã Uchiha', terms: ['cla uchiha', 'uchiha', 'sharingan'] },
  { id: 'team-survey-corps', label: 'Tropa de Exploração', terms: ['tropa de exploracao', 'survey corps', 'recon corps', 'scouts'] },
  { id: 'team-public-safety', label: 'Divisão Especial 4', terms: ['divisao especial 4', 'seguranca publica', 'public safety', 'cacadores de demonios'] },
  { id: 'team-jujutsu-tokyo', label: 'Escola Jujutsu de Tóquio', terms: ['jujutsu tokyo', 'feiticeiros jujutsu', 'tokyo jujutsu high'] },
  { id: 'team-mccall-pack', label: 'Alcateia McCall', terms: ['alcateia mccall', 'mccall pack', 'beacon hills', 'teen wolf'] },
  { id: 'team-winchesters', label: 'Caçadores / Homens de Letras', terms: ['winchester', 'homens de letras', 'men of letters', 'arcanjos', 'supernatural'] },
];

export function matchTeamQuery(query = '') {
  const q = normalize(query);
  if (!q) return null;
  for (const entry of TEAM_ALIASES) {
    if (entry.terms.some((term) => q === term || q.includes(term) || term.includes(q))) {
      return entry;
    }
  }
  return null;
}

export function buildCardSearchBlob(card = {}, factions = []) {
  const cardFactions = Array.isArray(factions) ? factions : [];
  const formNames = Array.isArray(card.forms)
    ? card.forms.map((f) => (typeof f === 'string' ? f : f?.name || '')).join(' ')
    : '';
  const tags = Array.isArray(card.tags) ? card.tags.join(' ') : String(card.tags || '');
  const aliases = Array.isArray(card.aliases) ? card.aliases.join(' ') : String(card.aliases || '');
  const factionText = cardFactions.map((f) => `${f.name || ''} ${(f.aliases || []).join(' ')}`).join(' ');
  return normalize([
    card.name,
    card.collection,
    card.series,
    card.role,
    card.entity_type,
    card.entityType,
    tags,
    aliases,
    formNames,
    factionText,
  ].filter(Boolean).join(' '));
}

export function searchCatalogCards(cards = [], query = '', options = {}) {
  const q = normalize(query);
  const factionMap = options.factionsByCardId || new Map();
  const matchedTeam = matchTeamQuery(q);
  if (!q) return { items: cards, matchedTeam: null };

  const tokens = q.split(' ').filter(Boolean);
  const scored = [];

  for (const card of cards) {
    const id = String(card.id || card.card_id || '');
    const nameNorm = normalize(card.name || '');
    const blob = buildCardSearchBlob(card, factionMap.get(id));

    let score = 0;
    if (nameNorm === q) score += 120;
    else if (nameNorm.includes(q)) score += 90;
    if (matchedTeam && matchedTeam.terms.some((t) => blob.includes(normalize(t)))) score += 85;

    const tokenHits = tokens.filter((tk) => blob.includes(tk)).length;
    if (tokenHits === tokens.length) score += 50 + tokenHits * 8;
    else if (score === 0) continue;

    scored.push({ card, score });
  }

  scored.sort((a, b) => b.score - a.score || String(a.card.name || '').localeCompare(String(b.card.name || ''), 'pt-BR'));
  return { items: scored.map((s) => s.card), matchedTeam };
}

export default { matchTeamQuery, buildCardSearchBlob, searchCatalogCards };
