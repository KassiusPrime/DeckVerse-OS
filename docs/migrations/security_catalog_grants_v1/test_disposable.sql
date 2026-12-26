-- Somente após iniciar transação em banco descartável vazio por operador.
-- psql -X -v ON_ERROR_STOP=1 -f test_disposable.sql
BEGIN;
CREATE TABLE public.collections (id text PRIMARY KEY, is_active boolean);
CREATE TABLE public.cards (id text PRIMARY KEY, is_active boolean);
CREATE TABLE public.card_forms (id text PRIMARY KEY, is_active boolean);
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_forms ENABLE ROW LEVEL SECURITY;
CREATE POLICY collections_public ON public.collections FOR SELECT TO anon,authenticated USING (is_active);
CREATE POLICY collections_admin_read_all ON public.collections FOR SELECT TO authenticated USING (current_setting('test.is_admin',true)='true');
CREATE POLICY cards_public ON public.cards FOR SELECT TO anon,authenticated USING (is_active);
CREATE POLICY forms_public ON public.card_forms FOR SELECT TO anon,authenticated USING (is_active);
CREATE POLICY collections_admin ON public.collections FOR UPDATE TO authenticated USING (current_setting('test.is_admin',true)='true') WITH CHECK (current_setting('test.is_admin',true)='true');
GRANT SELECT, UPDATE, TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON public.collections,public.cards,public.card_forms TO anon,authenticated;
\ir 01_up.sql
DO $$ DECLARE t text; r text; p text; BEGIN
 FOREACH t IN ARRAY ARRAY['collections','cards','card_forms'] LOOP
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
   FOREACH p IN ARRAY ARRAY['TRUNCATE','TRIGGER','REFERENCES','MAINTAIN'] LOOP
    IF has_table_privilege(r,'public.'||t,p) THEN RAISE EXCEPTION 'privilege remains: % % %',r,t,p; END IF;
   END LOOP;
   IF NOT has_table_privilege(r,'public.'||t,'SELECT') THEN RAISE EXCEPTION 'select lost'; END IF;
  END LOOP;
 END LOOP;
END $$;
INSERT INTO public.collections VALUES ('visible',true),('hidden',false);
SET LOCAL ROLE anon;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.collections)<>1 THEN RAISE EXCEPTION 'anon RLS SELECT'; END IF;
 BEGIN TRUNCATE public.collections; RAISE EXCEPTION 'anon TRUNCATE unexpectedly succeeded';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL test.is_admin='false';
DO $$ DECLARE affected integer; BEGIN
 IF (SELECT count(*) FROM public.collections)<>1 THEN RAISE EXCEPTION 'authenticated non-admin RLS SELECT'; END IF;
 UPDATE public.collections SET is_active=false WHERE id='visible';
 GET DIAGNOSTICS affected = ROW_COUNT;
 IF affected<>0 THEN RAISE EXCEPTION 'non-admin UPDATE unexpectedly changed % rows',affected; END IF;
 BEGIN TRUNCATE public.collections; RAISE EXCEPTION 'authenticated TRUNCATE unexpectedly succeeded';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SET LOCAL test.is_admin='true';
UPDATE public.collections SET is_active=false WHERE id='visible';
RESET ROLE;
DO $$ BEGIN IF (SELECT is_active FROM public.collections WHERE id='visible') IS DISTINCT FROM false THEN RAISE EXCEPTION 'admin update'; END IF; END $$;
ROLLBACK;
