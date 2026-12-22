-- Cada comando fora de BEGIN/COMMIT e sem runner que envolva tudo em transação.
SET lock_timeout = '2s';
SET statement_timeout = '30min';
CREATE INDEX CONCURRENTLY idx_cards_universe_v1 ON public.cards (collection_id,universe_code);
CREATE INDEX CONCURRENTLY idx_cards_publisher_v1 ON public.cards (publisher_id);
CREATE INDEX CONCURRENTLY idx_cards_era_v1 ON public.cards (collection_id,era_code);
CREATE INDEX CONCURRENTLY idx_cards_multiverse_group_v1 ON public.cards (multiverse_group_id);
CREATE INDEX CONCURRENTLY idx_universes_alt_pub_v1 ON public.universes (is_alternate_universe,publisher_id);
RESET lock_timeout;
RESET statement_timeout;
