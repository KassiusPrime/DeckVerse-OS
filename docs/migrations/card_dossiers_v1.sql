-- ARTEFATO DE PLANEJAMENTO, NÃO EXECUTAR EM PRODUÇÃO SEM REVISÃO/VALIDAÇÃO.
-- Requer backup verificado, teste de restauração e aprovação explícita.
BEGIN;
CREATE TABLE public.card_dossiers (
  card_id text PRIMARY KEY REFERENCES public.cards(id),
  entity_kind text NOT NULL CHECK (entity_kind IN ('CHARACTER','BOSS','ITEM','FORM')),
  continuity_scope text NOT NULL CHECK (length(btrim(continuity_scope)) > 0),
  schema_version text NOT NULL DEFAULT '1.0.0' CHECK (schema_version='1.0.0'),
  spoiler_level smallint NOT NULL CHECK (spoiler_level BETWEEN 0 AND 2),
  data jsonb NOT NULL CHECK (jsonb_typeof(data)='object'),
  evidence jsonb NOT NULL CHECK (jsonb_typeof(evidence)='array' AND jsonb_array_length(evidence)>0),
  editorial_status text NOT NULL,
  review_required boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  search_vector tsvector NOT NULL DEFAULT ''::tsvector
);
CREATE TABLE public.card_relations (
  source_card_id text NOT NULL REFERENCES public.cards(id),
  target_card_id text NOT NULL REFERENCES public.cards(id),
  relation_type text NOT NULL CHECK (relation_type IN ('form_of','bearer_of','rival_of','mentor_of','ally_of','alt_continuity_of')),
  continuity_scope text NOT NULL CHECK (length(btrim(continuity_scope)) > 0),
  evidence jsonb NOT NULL CHECK (jsonb_typeof(evidence)='array' AND jsonb_array_length(evidence)>0),
  review_required boolean NOT NULL DEFAULT true,
  PRIMARY KEY (source_card_id,target_card_id,relation_type,continuity_scope),
  CHECK (source_card_id <> target_card_id)
);
-- search_vector denormaliza dados de cards; gatilhos de AMBAS as tabelas
-- mantêm o índice sincronizado quando nome, sinopse ou dossiê são alterados.
CREATE FUNCTION public.dossier_search_refresh() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE c_name text; c_synopsis text;
BEGIN
  SELECT name, synopsis INTO c_name,c_synopsis FROM public.cards WHERE id=NEW.card_id;
  NEW.search_vector := to_tsvector('simple'::regconfig,
      coalesce(c_name,'') || ' ' || coalesce(c_synopsis,'') || ' ' ||
      coalesce(NEW.data #>> '{classification,species}','') || ' ' ||
      coalesce((NEW.data #> '{classification,affiliations}')::text,''));
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER card_dossiers_search_before BEFORE INSERT OR UPDATE ON public.card_dossiers
FOR EACH ROW EXECUTE FUNCTION public.dossier_search_refresh();
CREATE FUNCTION public.dossier_card_refresh() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.card_dossiers SET updated_at=now() WHERE card_id=NEW.id;
  RETURN NEW;
END $$;
CREATE TRIGGER card_dossiers_cards_after AFTER UPDATE OF name,synopsis ON public.cards
FOR EACH ROW WHEN (OLD.name IS DISTINCT FROM NEW.name OR OLD.synopsis IS DISTINCT FROM NEW.synopsis)
EXECUTE FUNCTION public.dossier_card_refresh();
CREATE INDEX card_dossiers_search_idx ON public.card_dossiers USING gin(search_vector);
ALTER TABLE public.card_dossiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_relations ENABLE ROW LEVEL SECURITY;
-- Sem policies: acesso RLS é negado por padrão. Definir permissões após revisão.
COMMIT;

-- ROLLBACK DESTRUTIVO (somente após backup e aprovação; NÃO executar junto):
-- BEGIN;
-- DROP TRIGGER card_dossiers_cards_after ON public.cards;
-- DROP TABLE public.card_relations;
-- DROP TABLE public.card_dossiers;
-- DROP FUNCTION public.dossier_card_refresh();
-- DROP FUNCTION public.dossier_search_refresh();
-- COMMIT;
