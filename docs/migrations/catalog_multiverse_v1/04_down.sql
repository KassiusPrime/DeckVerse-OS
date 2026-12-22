-- DESTRUTIVO PARA O NOVO ESQUEMA: bloqueado se existirem dados/vínculos.
BEGIN;
SET LOCAL lock_timeout = '2s';
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.cards WHERE publisher_id IS NOT NULL OR universe_code IS NOT NULL OR era_code IS NOT NULL OR multiverse_group_id IS NOT NULL)
 OR EXISTS(SELECT 1 FROM public.collections WHERE primary_publisher_id IS NOT NULL OR default_universe_code IS NOT NULL)
 OR EXISTS(SELECT 1 FROM public.publishers) OR EXISTS(SELECT 1 FROM public.universes) OR EXISTS(SELECT 1 FROM public.collection_publishers) OR EXISTS(SELECT 1 FROM public.eras) OR EXISTS(SELECT 1 FROM public.multiverse_groups)
 THEN RAISE EXCEPTION 'ROLLBACK_BLOCKED_NEW_DATA_REQUIRES_REVIEWED_ARCHIVE'; END IF;
END $$;
DROP TRIGGER collections_default_write_guard_v1 ON public.collections;
DROP TRIGGER collections_default_check_v1 ON public.collections;
DROP TRIGGER universes_default_check_v1 ON public.universes;
ALTER TABLE public.cards DROP CONSTRAINT cards_scoped_codes_require_collection_v1, DROP CONSTRAINT cards_publisher_v1_fk, DROP CONSTRAINT cards_universe_v1_fk, DROP CONSTRAINT cards_era_v1_fk, DROP CONSTRAINT cards_multiverse_group_v1_fk;
ALTER TABLE public.collections DROP CONSTRAINT collections_primary_publisher_v1_fk, DROP CONSTRAINT collections_default_universe_v1_fk;
DROP INDEX IF EXISTS public.idx_cards_universe_v1, public.idx_cards_publisher_v1, public.idx_cards_era_v1, public.idx_cards_multiverse_group_v1, public.idx_universes_alt_pub_v1;
ALTER TABLE public.cards DROP COLUMN publisher_id, DROP COLUMN universe_code, DROP COLUMN era_code, DROP COLUMN multiverse_group_id;
ALTER TABLE public.collections DROP COLUMN primary_publisher_id, DROP COLUMN default_universe_code;
DROP TABLE public.collection_publishers,public.eras,public.multiverse_groups,public.universes,public.publishers;
DROP FUNCTION public.catalog_check_defaults_v1(),public.catalog_default_write_guard_v1(),public.catalog_hierarchy_guard_v1();
COMMIT;
