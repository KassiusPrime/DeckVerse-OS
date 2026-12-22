-- Fase separada após up; valide em janela controlada e monitore locks.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '10min';
ALTER TABLE public.collections VALIDATE CONSTRAINT collections_primary_publisher_v1_fk;
ALTER TABLE public.collections VALIDATE CONSTRAINT collections_default_universe_v1_fk;
ALTER TABLE public.cards VALIDATE CONSTRAINT cards_scoped_codes_require_collection_v1;
ALTER TABLE public.cards VALIDATE CONSTRAINT cards_publisher_v1_fk;
ALTER TABLE public.cards VALIDATE CONSTRAINT cards_universe_v1_fk;
ALTER TABLE public.cards VALIDATE CONSTRAINT cards_era_v1_fk;
ALTER TABLE public.cards VALIDATE CONSTRAINT cards_multiverse_group_v1_fk;
COMMIT;
