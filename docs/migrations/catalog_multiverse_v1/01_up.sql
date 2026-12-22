-- PROPOSTA LOCAL. Não instalar automaticamente; exige pré-voo e aprovação.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';
-- Fail closed on collisions: never silently adopt a pre-existing object.
CREATE TABLE public.publishers (
 id text PRIMARY KEY, name text NOT NULL,
 kind text NOT NULL CHECK (kind IN ('publisher','imprint','studio','network','rights_holder')),
 parent_publisher_id text REFERENCES public.publishers(id),
 media_domain text NOT NULL CHECK (media_domain IN ('comics','anime_manga','games','animation','cinema_tv','literature','multimedia')),
 country_code text, slug text NOT NULL UNIQUE, is_active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT publishers_not_self CHECK (parent_publisher_id IS DISTINCT FROM id)
);
CREATE TABLE public.universes (
 code text PRIMARY KEY, collection_id text NOT NULL REFERENCES public.collections(id),
 publisher_id text REFERENCES public.publishers(id), name text NOT NULL,
 continuity_kind text NOT NULL CHECK (continuity_kind IN ('MAIN','ALTERNATE','REBOOT','ADAPTATION','ELSEWORLDS','TIMELINE','ANTHOLOGY_ENTRY')),
 is_alternate_universe boolean NOT NULL DEFAULT false, designation text,
 parent_universe_code text, synopsis text, is_active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT universes_collection_code_key UNIQUE(collection_id,code),
 CONSTRAINT universes_not_self CHECK (parent_universe_code IS DISTINCT FROM code),
 CONSTRAINT universes_parent_fk FOREIGN KEY (collection_id,parent_universe_code) REFERENCES public.universes(collection_id,code)
);
CREATE TABLE public.collection_publishers (
 collection_id text NOT NULL REFERENCES public.collections(id), publisher_id text NOT NULL REFERENCES public.publishers(id),
 role text NOT NULL CHECK (role IN ('primary_publisher','imprint','adaptation_studio','licensor')),
 PRIMARY KEY (collection_id,publisher_id,role)
);
CREATE TABLE public.eras (
 code text PRIMARY KEY, collection_id text NOT NULL REFERENCES public.collections(id), name text NOT NULL,
 is_active boolean NOT NULL DEFAULT true, metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
 CONSTRAINT eras_collection_code_key UNIQUE(collection_id,code)
);
CREATE TABLE public.multiverse_groups (
 id text PRIMARY KEY, canonical_name text NOT NULL, metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
 is_active boolean NOT NULL DEFAULT true
);
ALTER TABLE public.collections ADD COLUMN primary_publisher_id text, ADD COLUMN default_universe_code text;
ALTER TABLE public.cards ADD COLUMN publisher_id text, ADD COLUMN universe_code text,
 ADD COLUMN era_code text, ADD COLUMN multiverse_group_id text;
ALTER TABLE public.collections ADD CONSTRAINT collections_primary_publisher_v1_fk FOREIGN KEY (primary_publisher_id) REFERENCES public.publishers(id) NOT VALID;
ALTER TABLE public.collections ADD CONSTRAINT collections_default_universe_v1_fk FOREIGN KEY (id,default_universe_code) REFERENCES public.universes(collection_id,code) DEFERRABLE INITIALLY DEFERRED NOT VALID;
ALTER TABLE public.cards ADD CONSTRAINT cards_scoped_codes_require_collection_v1 CHECK (collection_id IS NOT NULL OR (universe_code IS NULL AND era_code IS NULL)) NOT VALID;
ALTER TABLE public.cards ADD CONSTRAINT cards_publisher_v1_fk FOREIGN KEY (publisher_id) REFERENCES public.publishers(id) NOT VALID;
ALTER TABLE public.cards ADD CONSTRAINT cards_universe_v1_fk FOREIGN KEY (collection_id,universe_code) REFERENCES public.universes(collection_id,code) NOT VALID;
ALTER TABLE public.cards ADD CONSTRAINT cards_era_v1_fk FOREIGN KEY (collection_id,era_code) REFERENCES public.eras(collection_id,code) NOT VALID;
ALTER TABLE public.cards ADD CONSTRAINT cards_multiverse_group_v1_fk FOREIGN KEY (multiverse_group_id) REFERENCES public.multiverse_groups(id) NOT VALID;

-- Serializar alterações de hierarquia/default em transações SERIALIZABLE.
-- Sob concorrência, abortos 40001 devem ser retentados pela aplicação autorizada.
CREATE FUNCTION public.catalog_hierarchy_guard_v1() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE cycle_found boolean;
BEGIN
 IF current_setting('transaction_isolation') <> 'serializable' THEN RAISE EXCEPTION 'CATALOG_HIERARCHY_REQUIRES_SERIALIZABLE'; END IF;
 PERFORM pg_advisory_xact_lock(178433, 1);
 IF TG_TABLE_NAME='publishers' THEN
  IF NEW.parent_publisher_id IS NOT NULL THEN
   WITH RECURSIVE ancestors(id,parent,path,cyclic) AS (
     SELECT p.id,p.parent_publisher_id,ARRAY[p.id],false FROM public.publishers p WHERE p.id=NEW.parent_publisher_id
     UNION ALL SELECT p.id,p.parent_publisher_id,a.path||p.id,p.id=ANY(a.path)
     FROM public.publishers p JOIN ancestors a ON p.id=a.parent WHERE NOT a.cyclic
   ) SELECT EXISTS(SELECT 1 FROM ancestors WHERE id=NEW.id OR cyclic) INTO cycle_found;
   IF cycle_found OR NEW.parent_publisher_id=NEW.id THEN RAISE EXCEPTION 'PUBLISHER_CYCLE'; END IF;
  END IF;
 ELSIF TG_TABLE_NAME='universes' THEN
  IF NEW.parent_universe_code IS NOT NULL THEN
   WITH RECURSIVE ancestors(code,parent,path,cyclic) AS (
     SELECT u.code,u.parent_universe_code,ARRAY[u.code],false FROM public.universes u WHERE u.code=NEW.parent_universe_code
     UNION ALL SELECT u.code,u.parent_universe_code,a.path||u.code,u.code=ANY(a.path)
     FROM public.universes u JOIN ancestors a ON u.code=a.parent WHERE NOT a.cyclic
   ) SELECT EXISTS(SELECT 1 FROM ancestors WHERE code=NEW.code OR cyclic) INTO cycle_found;
   IF cycle_found OR NEW.parent_universe_code=NEW.code THEN RAISE EXCEPTION 'UNIVERSE_CYCLE'; END IF;
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER publishers_hierarchy_guard_v1 BEFORE INSERT OR UPDATE ON public.publishers FOR EACH ROW EXECUTE FUNCTION public.catalog_hierarchy_guard_v1();
CREATE TRIGGER universes_hierarchy_guard_v1 BEFORE INSERT OR UPDATE ON public.universes FOR EACH ROW EXECUTE FUNCTION public.catalog_hierarchy_guard_v1();
-- Default NULL é permitido; quando definido deve ser ativo e ser MAIN ou ANTHOLOGY_ENTRY.
-- A escolha editorial de qual entrada de antologia é default permanece manual.
CREATE FUNCTION public.catalog_default_write_guard_v1() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
 IF (TG_OP='INSERT' AND NEW.default_universe_code IS NOT NULL) OR (TG_OP='UPDATE' AND NEW.default_universe_code IS DISTINCT FROM OLD.default_universe_code) THEN
   IF current_setting('transaction_isolation') <> 'serializable' THEN RAISE EXCEPTION 'CATALOG_DEFAULT_REQUIRES_SERIALIZABLE'; END IF;
   PERFORM pg_advisory_xact_lock(178433,1);
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER collections_default_write_guard_v1 BEFORE INSERT OR UPDATE ON public.collections FOR EACH ROW EXECUTE FUNCTION public.catalog_default_write_guard_v1();
CREATE FUNCTION public.catalog_check_defaults_v1() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM public.collections c LEFT JOIN public.universes u ON u.collection_id=c.id AND u.code=c.default_universe_code WHERE c.default_universe_code IS NOT NULL AND (u.code IS NULL OR NOT u.is_active OR u.continuity_kind NOT IN ('MAIN','ANTHOLOGY_ENTRY'))) THEN
   RAISE EXCEPTION 'INVALID_DEFAULT_UNIVERSE';
 END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER collections_default_check_v1 AFTER INSERT OR UPDATE ON public.collections DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.catalog_check_defaults_v1();
CREATE CONSTRAINT TRIGGER universes_default_check_v1 AFTER INSERT OR UPDATE OR DELETE ON public.universes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.catalog_check_defaults_v1();

ALTER TABLE public.publishers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_publishers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.multiverse_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY publishers_public_v1 ON public.publishers FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY universes_public_v1 ON public.universes FOR SELECT TO anon, authenticated USING (is_active AND EXISTS (SELECT 1 FROM public.collections c WHERE c.id=collection_id AND c.is_active));
CREATE POLICY collection_publishers_public_v1 ON public.collection_publishers FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.collections c WHERE c.id=collection_id AND c.is_active) AND EXISTS (SELECT 1 FROM public.publishers p WHERE p.id=publisher_id AND p.is_active));
CREATE POLICY eras_public_v1 ON public.eras FOR SELECT TO anon, authenticated USING (is_active AND EXISTS (SELECT 1 FROM public.collections c WHERE c.id=collection_id AND c.is_active));
CREATE POLICY multiverse_groups_public_v1 ON public.multiverse_groups FOR SELECT TO anon, authenticated USING (is_active);
REVOKE ALL ON public.publishers,public.universes,public.collection_publishers,public.eras,public.multiverse_groups FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.publishers,public.universes,public.collection_publishers,public.eras,public.multiverse_groups TO anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.publishers,public.universes,public.collection_publishers,public.eras,public.multiverse_groups TO service_role;
REVOKE ALL ON FUNCTION public.catalog_hierarchy_guard_v1(),public.catalog_default_write_guard_v1(),public.catalog_check_defaults_v1() FROM PUBLIC,anon,authenticated;
COMMIT;
