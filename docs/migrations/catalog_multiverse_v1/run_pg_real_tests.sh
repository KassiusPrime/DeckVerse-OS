#!/bin/sh
# APENAS banco LOCAL descartável deckverse_test vazio. Não aceita banco de produção.
set -eu
: "${DATABASE_URL:?Configure DATABASE_URL para PostgreSQL local descartável deckverse_test}"
# Aceitar somente formas equivalentes sem parâmetros/host/credenciais.
case "$DATABASE_URL" in
  deckverse_test|postgresql:///deckverse_test) ;;
  *) echo 'ERRO: use deckverse_test ou postgresql:///deckverse_test; sem host ou parâmetros' >&2; exit 1;;
esac
command -v psql >/dev/null 2>&1 || { echo 'ERRO: instale psql' >&2; exit 1; }
HERE=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
# Libpq usa URL como PGDATABASE; evita passá-la na linha de comando.
PGDATABASE=deckverse_test; export PGDATABASE
PSQL='psql'
query() { "$PSQL" -X -v ON_ERROR_STOP=1 -q -t -A "$@"; }
identity=$(query -c "SELECT current_database() || '|' || COALESCE(inet_server_addr()::text,'unix') || '|' || current_setting('is_superuser');")
case "$identity" in deckverse_test\|unix\|on) ;; *) echo 'ERRO: exige socket Unix, banco deckverse_test e superusuário descartável' >&2; exit 1;; esac
# Never touch an existing schema: this script creates and drops objects.
empty=$(query -c "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','S');")
[ "$empty" = 0 ] || { echo 'ERRO: esquema public deve estar vazio' >&2; exit 1; }
query <<'SQL'
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
 IF NOT (SELECT rolbypassrls FROM pg_roles WHERE rolname='service_role') THEN RAISE EXCEPTION 'service_role requer BYPASSRLS no ambiente descartável'; END IF;
END $$;
CREATE TABLE public.collections(id text PRIMARY KEY,name text,is_active boolean NOT NULL DEFAULT true);
CREATE TABLE public.cards(id text PRIMARY KEY,collection_id text REFERENCES public.collections(id) ON UPDATE CASCADE,name text,is_active boolean NOT NULL DEFAULT true);
CREATE TABLE public.card_forms(id text PRIMARY KEY,card_id text NOT NULL REFERENCES public.cards(id) ON UPDATE CASCADE ON DELETE CASCADE,name text,is_active boolean NOT NULL DEFAULT true);
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
CREATE POLICY collections_test_read ON public.collections FOR SELECT TO anon,authenticated USING(is_active);
GRANT SELECT ON public.collections TO anon,authenticated;
INSERT INTO public.collections(id,name) VALUES ('c1','C1'),('c2','C2');
INSERT INTO public.cards(id,collection_id,name) VALUES ('card1','c1','Card');
SQL
query -f "$HERE/01_up.sql"
query -f "$HERE/02_validate.sql"
# psql sem --single-transaction: cada CREATE INDEX CONCURRENTLY é independente.
query -f "$HERE/03_indexes_concurrently.sql"
query <<'SQL'
BEGIN ISOLATION LEVEL SERIALIZABLE;
INSERT INTO public.publishers(id,name,kind,media_domain,slug) VALUES ('a','A','publisher','comics','a'),('b','B','publisher','comics','b'),('c','C','publisher','comics','c');
UPDATE public.publishers SET parent_publisher_id='a' WHERE id='b';
UPDATE public.publishers SET parent_publisher_id='b' WHERE id='c';
INSERT INTO public.universes(code,collection_id,name,continuity_kind) VALUES ('u1','c1','U1','MAIN'),('u2','c1','U2','ALTERNATE'),('u3','c1','U3','ALTERNATE'),('u4','c2','U4','MAIN');
UPDATE public.universes SET parent_universe_code='u1' WHERE code='u2';
UPDATE public.universes SET parent_universe_code='u2' WHERE code='u3';
INSERT INTO public.eras(code,collection_id,name) VALUES ('era1','c1','Era');
INSERT INTO public.multiverse_groups(id,canonical_name) VALUES ('g','Group');
UPDATE public.collections SET default_universe_code='u1' WHERE id='c1';
COMMIT;
SQL
expect_fail() {
  description=$1; sql=$2; expected=$3
  # Never print database URL or credentials in logs.
  err=$(mktemp); if query -c "$sql" > /dev/null 2>"$err"; then rm -f "$err"; echo "FALHOU: $description" >&2; exit 1; fi
  if ! grep -qi "$expected" "$err"; then cat "$err" >&2; rm -f "$err"; echo "Erro diferente do esperado: $description" >&2; exit 1; fi
  rm -f "$err"; echo "OK: $description"
}
expect_fail 'universo de outra coleção' "UPDATE public.cards SET universe_code='u4' WHERE id='card1'" 'foreign key'
expect_fail 'ciclo indireto editoras' "BEGIN ISOLATION LEVEL SERIALIZABLE; UPDATE public.publishers SET parent_publisher_id='c' WHERE id='a'; COMMIT" 'PUBLISHER_CYCLE'
expect_fail 'ciclo direto editoras' "BEGIN ISOLATION LEVEL SERIALIZABLE; UPDATE public.publishers SET parent_publisher_id='a' WHERE id='a'; COMMIT" 'PUBLISHER_CYCLE'
expect_fail 'ciclo indireto universos' "BEGIN ISOLATION LEVEL SERIALIZABLE; UPDATE public.universes SET parent_universe_code='u3' WHERE code='u1'; COMMIT" 'UNIVERSE_CYCLE'
expect_fail 'era desconhecida' "UPDATE public.cards SET era_code='missing' WHERE id='card1'" 'foreign key'
expect_fail 'grupo desconhecido' "UPDATE public.cards SET multiverse_group_id='missing' WHERE id='card1'" 'foreign key'
for role in anon authenticated; do
 for tab in publishers universes collection_publishers eras multiverse_groups; do
  query -c "SET ROLE $role; SELECT * FROM public.$tab" >/dev/null
  expect_fail "$role não escreve $tab" "SET ROLE $role; DELETE FROM public.$tab" 'permission denied'
 done
done
query -c "SET ROLE service_role; INSERT INTO public.multiverse_groups(id,canonical_name) VALUES ('service','service');" >/dev/null
err=$(mktemp)
if query -f "$HERE/04_down.sql" >/dev/null 2>"$err"; then rm -f "$err"; echo 'FALHOU: rollback deveria recusar dados' >&2; exit 1; fi
grep -q 'ROLLBACK_BLOCKED' "$err" || { cat "$err" >&2; rm -f "$err"; exit 1; }; rm -f "$err"
query <<'SQL'
BEGIN ISOLATION LEVEL SERIALIZABLE;
UPDATE public.collections SET default_universe_code=NULL;
DELETE FROM public.multiverse_groups; DELETE FROM public.eras;
DELETE FROM public.universes WHERE code IN ('u1','u2','u3','u4');
DELETE FROM public.publishers WHERE id IN ('a','b','c'); COMMIT;
SQL
query -f "$HERE/04_down.sql"
query -f "$HERE/01_up.sql"
query -f "$HERE/02_validate.sql"
query -f "$HERE/03_indexes_concurrently.sql"
query -f "$HERE/04_down.sql"
query -c 'DROP TABLE public.card_forms,public.cards,public.collections;' >/dev/null
echo 'OK: up, validate, índices concorrentes, integridade, RLS, rollback e reaplicação. Papéis de teste podem permanecer no cluster.'
