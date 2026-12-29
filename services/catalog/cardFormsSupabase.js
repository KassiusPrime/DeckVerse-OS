const SUPA_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPA_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_KEY || '';

async function supaGet(path) {
  if (!SUPA_URL || !SUPA_KEY) return [];
  const res = await fetch(`${SUPA_URL}${path}`, {
    headers: {
      apikey: SUPA_KEY,
      Authorization: `Bearer ${SUPA_KEY}`,
    },
  });
  if (!res.ok) return [];
  return res.json();
}

export async function fetchCardFormsAndLinkedItem(card) {
  if (!card?.id) return { dbForms: [], linkedItem: null };
  const qid = encodeURIComponent(card.id);
  const [formsRes, itemRes] = await Promise.all([
    supaGet(`/rest/v1/card_forms?select=*&card_id=eq.${qid}&is_active=eq.true&order=order_index.asc`).catch(() => []),
    card.linked_item_id
      ? supaGet(`/rest/v1/cards?select=id,name,image_url,emblem_variant,accent_color&id=eq.${encodeURIComponent(card.linked_item_id)}&limit=1`).catch(() => [])
      : Promise.resolve([]),
  ]);
  return {
    dbForms: Array.isArray(formsRes) ? formsRes : [],
    linkedItem: Array.isArray(itemRes) && itemRes[0] ? itemRes[0] : null,
  };
}
