-- Somente cluster Unix local descartável, banco deckverse_test vazio; roles já existentes.
\set ON_ERROR_STOP on
DO $$ BEGIN
 IF current_database()<>'deckverse_test' OR inet_server_addr() IS NOT NULL OR current_setting('is_superuser')<>'on' THEN RAISE EXCEPTION 'REQUIRES_DISPOSABLE_LOCAL_SUPERUSER'; END IF;
 IF EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','S')) THEN RAISE EXCEPTION 'PUBLIC_SCHEMA_NOT_EMPTY'; END IF;
END $$;
BEGIN;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['economy_ledger','rosters','market_listings','profiles','game_settings','admin_audit_log','gacha_rolls','trades','acervo_import_items','acervo_import_jobs','boss_encounter_profiles','card_equipment','challenge_definitions','daily_market_purchases','discord_deck_cards','discord_decks','gacha_banner_state','gacha_banners','gifts','media_assets','mudae_imports','player_card_artwork','player_card_preferences','player_challenge_claims','player_collection_preferences','player_game_state','support_entries'] LOOP
  EXECUTE format('CREATE TABLE public.%I (id integer PRIMARY KEY, is_active boolean)',t);
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('CREATE POLICY fixture_read ON public.%I FOR SELECT TO anon,authenticated USING (is_active)',t);
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON public.%I TO anon,authenticated',t);
 END LOOP;
 -- Cinco exceções observadas, sem retirar DML de anon.
 FOREACH t IN ARRAY ARRAY['admin_audit_log','economy_ledger','gacha_rolls','profiles','rosters'] LOOP
  EXECUTE format('REVOKE INSERT, UPDATE, DELETE ON public.%I FROM authenticated',t);
 END LOOP;
END $$;
COMMIT;
-- 01_up usa sua própria transação. O teste destina-se somente a banco vazio descartável.
\ir 01_up.sql
BEGIN;
DO $$ DECLARE t text; r text; priv text; BEGIN
 FOREACH t IN ARRAY ARRAY['economy_ledger','rosters','market_listings','profiles','game_settings','admin_audit_log','gacha_rolls','trades','acervo_import_items','acervo_import_jobs','boss_encounter_profiles','card_equipment','challenge_definitions','daily_market_purchases','discord_deck_cards','discord_decks','gacha_banner_state','gacha_banners','gifts','media_assets','mudae_imports','player_card_artwork','player_card_preferences','player_challenge_claims','player_collection_preferences','player_game_state','support_entries'] LOOP
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
   FOREACH priv IN ARRAY ARRAY['TRUNCATE','TRIGGER','REFERENCES','MAINTAIN'] LOOP
    IF has_table_privilege(r,'public.'||t,priv) THEN RAISE EXCEPTION 'privilege remains: % % %',r,t,priv; END IF;
   END LOOP;
   IF NOT has_table_privilege(r,'public.'||t,'SELECT') THEN RAISE EXCEPTION 'SELECT changed: % %',r,t; END IF;
   IF t NOT IN ('admin_audit_log','economy_ledger','gacha_rolls','profiles','rosters') THEN
    FOREACH priv IN ARRAY ARRAY['INSERT','UPDATE','DELETE'] LOOP
     IF NOT has_table_privilege(r,'public.'||t,priv) THEN RAISE EXCEPTION 'DML changed: % % %',r,t,priv; END IF;
    END LOOP;
   END IF;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename=t AND policyname='fixture_read') THEN RAISE EXCEPTION 'policy changed: %',t; END IF;
 END LOOP;
 FOREACH t IN ARRAY ARRAY['admin_audit_log','economy_ledger','gacha_rolls','profiles','rosters'] LOOP
  FOREACH priv IN ARRAY ARRAY['INSERT','UPDATE','DELETE'] LOOP
   IF NOT has_table_privilege('anon','public.'||t,priv) OR has_table_privilege('authenticated','public.'||t,priv) THEN RAISE EXCEPTION 'DML changed: % %',t,priv; END IF;
  END LOOP;
 END LOOP;
END $$;
SET LOCAL ROLE anon;
DO $$ BEGIN
 BEGIN TRUNCATE public.market_listings; RAISE EXCEPTION 'TRUNCATE unexpectedly succeeded'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 BEGIN TRUNCATE public.economy_ledger; RAISE EXCEPTION 'TRUNCATE unexpectedly succeeded'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
ROLLBACK;
-- Cleanup is confined to the disposable DB and only runs after successful assertions.
BEGIN;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['economy_ledger','rosters','market_listings','profiles','game_settings','admin_audit_log','gacha_rolls','trades','acervo_import_items','acervo_import_jobs','boss_encounter_profiles','card_equipment','challenge_definitions','daily_market_purchases','discord_deck_cards','discord_decks','gacha_banner_state','gacha_banners','gifts','media_assets','mudae_imports','player_card_artwork','player_card_preferences','player_challenge_claims','player_collection_preferences','player_game_state','support_entries'] LOOP EXECUTE format('DROP TABLE public.%I',t); END LOOP; END $$;
COMMIT;
