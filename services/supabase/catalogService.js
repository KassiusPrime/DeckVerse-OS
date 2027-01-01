import { getSupabaseBrowserClient, isSupabaseConfigured } from './client.js';
import { stripRetiredEntityStats } from '../../src/utils/catalogSynopsisPolicy.js';

const RETIRED_PREFIXES = ['COL-05'];
const PAGE_SIZE = 250;
const normalize = (value) => String(value || '').trim();
const isRetired = (collectionId) => RETIRED_PREFIXES.some((prefix) => normalize(collectionId).toUpperCase().startsWith(prefix));

async function fetchAllPages(buildQuery, label = 'catalog') {
  const rows = [];
  let from = 0;
  while (true) {
    const result = await buildQuery().range(from, from + PAGE_SIZE - 1);
    if (result.error) throw result.error;
    const batch = result.data || [];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
    if (from > 100000) throw new Error(`Paginação excedeu o limite de segurança ao carregar ${label}.`);
  }
  return rows;
}

async function fetchWithSchemaFallback(queries, label) {
  let lastError = null;
  for (let i = 0; i < queries.length; i += 1) {
    try {
      return await fetchAllPages(queries[i], i === 0 ? label : `${label} (compatibilidade ${i})`);
    } catch (error) {
      lastError = error;
      const text = `${error?.code || ''} ${error?.message || ''}`.toLowerCase();
      const isMissingColumn = text.includes('42703') || text.includes('column') || text.includes('synopsis') || text.includes('form_type') || text.includes('era');
      if (!isMissingColumn || i === queries.length - 1) throw error;
    }
  }
  throw lastError;
}

export function toPublicCollection(row) {
  return { id: row.id, name: row.name, synopsis: row.synopsis || '', description: row.description || '', category: row.category || '', coverUrl: row.cover_url || row.image_url || '', tags: Array.isArray(row.tags) ? row.tags : [], parentCollectionId: row.parent_collection_id || row.parentCollectionId || null, parent_collection_id: row.parent_collection_id || row.parentCollectionId || null };
}

export function toPublicCard(row) {
  const rarity = String(row.rarity || '').trim();
  return stripRetiredEntityStats({
    id: row.id, name: row.name, entityType: row.entity_type || 'character', rarity,
    rarityReviewed: Boolean(rarity), role: row.role || '', imageUrl: row.image_url || '',
    synopsis: row.synopsis || '', description: row.description || '',
    era: row.era || '', version: row.era || row.version || '',
    collectionId: row.collection_id, collectionName: row.collections?.name || '', tags: Array.isArray(row.tags) ? row.tags : [], aliases: Array.isArray(row.aliases) ? row.aliases : [], continuity: row.continuity || 'Principal', sub_group: row.sub_group || 'Geral', is_non_canonical: Boolean(row.is_non_canonical), linked_item_id: row.linked_item_id || '', linkedItemId: row.linked_item_id || '', emblem_variant: row.emblem_variant || '', accent_color: row.accent_color || '',
  });
}

export function toPublicForm(row) {
  return {
    id: row.id, cardId: row.card_id, name: row.name, rarity: row.rarity || '',
    imageUrl: row.image_url || '', synopsis: row.synopsis || '', description: row.description || '',
    formType: row.form_type || '', form_type: row.form_type || '',
    era: row.era || '', version: row.era || row.version || '',
    order: Number(row.order_index || 1), collectionId: row.cards?.collection_id || '',
    baseName: row.cards?.name || '', baseEntityType: row.cards?.entity_type || 'character',
  };
}


const IDB_NAME = 'DeckVerseCatalogDB';
const IDB_STORE = 'cache';
const IDB_KEY = 'catalog_v12';

function openCatalogDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no-idb'));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readCatalogCache() {
  try {
    try { localStorage.removeItem('DECKVERSE_CATALOG_CACHE_V2'); } catch {}
    const db = await openCatalogDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const get = tx.objectStore(IDB_STORE).get(IDB_KEY);
      get.onsuccess = () => resolve(get.result?.data || null);
      get.onerror = () => resolve(null);
    });
  } catch { return null; }
}

async function writeCatalogCache(data) {
  try {
    const db = await openCatalogDB();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({ ts: Date.now(), data }, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {}
}

export async function loadPublicCatalog() {
  if (!isSupabaseConfigured()) {
    const { db } = await import('../../deckverseClient.js');
    const [collections, cards, items, bosses] = await Promise.all([db.entities.Collection.list(''), db.entities.Card.list(''), db.entities.Item.list(''), db.entities.Boss.list('')]);
    const visibleCollections = (collections || []).filter((entry) => !isRetired(entry.code || entry.id));
    const namesById = new Map(visibleCollections.flatMap((entry) => [[entry.id, entry.name], [entry.code, entry.name]]));
    const mappedCards = [...(cards || []).map((entry) => ({ ...entry, entity_type: 'character' })), ...(items || []).map((entry) => ({ ...entry, entity_type: 'item' })), ...(bosses || []).map((entry) => ({ ...entry, entity_type: 'boss' }))]
      .filter((entry) => !isRetired(entry.collection_id || entry.collectionCode))
      .map((entry) => toPublicCard({ ...stripRetiredEntityStats(entry), collections: { name: namesById.get(entry.collection_id || entry.collectionCode) || '' } }));
    const legacyForms = [];
    for (const card of [...(cards || []), ...(bosses || [])]) for (const form of Array.isArray(card.forms) ? card.forms : []) {
      const normalized = typeof form === 'string' ? { name: form } : form || {};
      legacyForms.push({
        id: normalized.id || `${card.id || card.card_id}:${normalized.name || normalized.title || 'form'}`,
        cardId: card.id || card.card_id, name: normalized.name || normalized.title || 'Forma',
        rarity: normalized.rarity || '', imageUrl: normalized.image_url || normalized.imageUrl || '',
        synopsis: normalized.synopsis || '', description: normalized.description || normalized.lore || '',
        formType: normalized.form_type || normalized.formType || '', form_type: normalized.form_type || normalized.formType || '',
        era: normalized.era || normalized.version || '',
        order: Number(normalized.order || normalized.order_index || 1),
        collectionId: card.collection_id || card.collectionCode || '', baseName: card.name || '',
        baseEntityType: card.entity_type || ((bosses || []).includes(card) ? 'boss' : 'character'),
      });
    }
    return { source: 'LEGACY_READ_ONLY', collections: visibleCollections.map(toPublicCollection), cards: mappedCards, forms: legacyForms };
  }

  const supabase = getSupabaseBrowserClient();
  const collectionsPrimary = () => supabase.from('collections').select('id, name, synopsis, description, category, cover_url, tags, parent_collection_id').eq('is_active', true).order('name').order('id');
  const collectionsLegacy = () => supabase.from('collections').select('id, name, description, category, cover_url').eq('is_active', true).order('name').order('id');

  const cardsExtended = () => supabase.from('cards').select('id, collection_id, name, entity_type, rarity, role, image_url, synopsis, description, era, tags, aliases, continuity, sub_group, is_non_canonical, linked_item_id, emblem_variant, accent_color, collections!inner(name, is_active)').eq('is_active', true).eq('collections.is_active', true).order('name').order('id');
  const cardsPrimary = () => supabase.from('cards').select('id, collection_id, name, entity_type, rarity, role, image_url, synopsis, description, collections!inner(name, is_active)').eq('is_active', true).eq('collections.is_active', true).order('name').order('id');
  const cardsLegacy = () => supabase.from('cards').select('id, collection_id, name, entity_type, rarity, role, image_url, description, collections!inner(name, is_active)').eq('is_active', true).eq('collections.is_active', true).order('name').order('id');

  const formsExtended = () => supabase.from('card_forms').select('id, card_id, name, rarity, image_url, synopsis, description, form_type, era, order_index, cards!inner(name, entity_type, collection_id, is_active, collections!inner(is_active))').eq('is_active', true).eq('cards.is_active', true).eq('cards.collections.is_active', true).order('order_index').order('id');
  const formsPrimary = () => supabase.from('card_forms').select('id, card_id, name, rarity, image_url, synopsis, description, order_index, cards!inner(name, entity_type, collection_id, is_active, collections!inner(is_active))').eq('is_active', true).eq('cards.is_active', true).eq('cards.collections.is_active', true).order('order_index').order('id');
  const formsLegacy = () => supabase.from('card_forms').select('id, card_id, name, rarity, image_url, description, order_index, cards!inner(name, entity_type, collection_id, is_active, collections!inner(is_active))').eq('is_active', true).eq('cards.is_active', true).eq('cards.collections.is_active', true).order('order_index').order('id');

  const cached = await readCatalogCache();
  if (cached?.collections?.length && cached?.cards?.length) {
    Promise.all([
      fetchWithSchemaFallback([collectionsPrimary, collectionsLegacy], 'coleções'),
      fetchWithSchemaFallback([cardsExtended, cardsPrimary, cardsLegacy], 'cards'),
      fetchWithSchemaFallback([formsExtended, formsPrimary, formsLegacy], 'formas'),
    ]).then(([c2, k2, f2]) => {
      writeCatalogCache({
        source: 'SUPABASE',
        collections: c2.filter((e) => !isRetired(e.id)).map(toPublicCollection),
        cards: k2.filter((e) => !isRetired(e.collection_id)).map(toPublicCard),
        forms: f2.filter((e) => !isRetired(e.cards?.collection_id)).map(toPublicForm),
      });
    }).catch(() => {});
    return cached;
  }
  const [collections, cards, forms] = await Promise.all([
    fetchWithSchemaFallback([collectionsPrimary, collectionsLegacy], 'coleções'),
    fetchWithSchemaFallback([cardsExtended, cardsPrimary, cardsLegacy], 'cards'),
    fetchWithSchemaFallback([formsExtended, formsPrimary, formsLegacy], 'formas'),
  ]);

  const payload = {
    source: 'SUPABASE',
    collections: collections.filter((entry) => !isRetired(entry.id)).map(toPublicCollection),
    cards: cards.filter((entry) => !isRetired(entry.collection_id)).map(toPublicCard),
    forms: forms.filter((entry) => !isRetired(entry.cards?.collection_id)).map(toPublicForm),
  };
  writeCatalogCache(payload);
  return payload;
}

export default { loadPublicCatalog, toPublicCollection, toPublicCard, toPublicForm };
