-- PROPOSTA isolada; nenhuma autorização de aplicação em produção.
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON public.collections, public.cards, public.card_forms FROM anon, authenticated;
