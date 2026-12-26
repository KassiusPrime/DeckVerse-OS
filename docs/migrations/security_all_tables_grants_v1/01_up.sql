-- PROPOSTA, nunca aplicada automaticamente; aprovação separada obrigatória.
BEGIN;
SET LOCAL lock_timeout = '2s';
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON
 public.economy_ledger,
 public.rosters,
 public.market_listings,
 public.profiles,
 public.game_settings,
 public.admin_audit_log,
 public.gacha_rolls,
 public.trades,
 public.acervo_import_items,
 public.acervo_import_jobs,
 public.boss_encounter_profiles,
 public.card_equipment,
 public.challenge_definitions,
 public.daily_market_purchases,
 public.discord_deck_cards,
 public.discord_decks,
 public.gacha_banner_state,
 public.gacha_banners,
 public.gifts,
 public.media_assets,
 public.mudae_imports,
 public.player_card_artwork,
 public.player_card_preferences,
 public.player_challenge_claims,
 public.player_collection_preferences,
 public.player_game_state,
 public.support_entries
 FROM anon, authenticated;
COMMIT;
