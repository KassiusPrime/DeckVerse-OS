import { getSupabaseBrowserClient } from '../supabase/client.js';

export async function fetchCardFormsAndLinkedItem(card) {
  if (!card?.id) return { dbForms: [], linkedItem: null };
  const supabase = getSupabaseBrowserClient();
  const [formsRes, itemRes] = await Promise.all([
    supabase.from('card_forms').select('*').eq('card_id', card.id).eq('is_active', true).order('order_index', { ascending: true }),
    card.linked_item_id
      ? supabase.from('cards').select('id, name, image_url, emblem_variant, accent_color').eq('id', card.linked_item_id).eq('is_active', true).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (formsRes.error) throw formsRes.error;
  if (itemRes.error) throw itemRes.error;
  return { dbForms: formsRes.data || [], linkedItem: itemRes.data || null };
}
