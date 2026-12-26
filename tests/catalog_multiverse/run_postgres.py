#!/usr/bin/env python3
"""Teste apenas contra PostgreSQL descartável local deckverse_catalog_test."""
import os, subprocess, sys, time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
MIG=ROOT/'docs/migrations/catalog_multiverse_v1'
if os.environ.get('CATALOG_DISPOSABLE')!='1' or os.environ.get('PGHOST') not in ('localhost','127.0.0.1') or os.environ.get('PGDATABASE')!='deckverse_catalog_test' or os.environ.get('PGUSER')!='postgres':
    sys.exit('Refusado: requer PostgreSQL descartável local explícito')
def psql(sql=None, file=None, ok=True, expected=None):
    cmd=['psql','-X','-v','ON_ERROR_STOP=1','-q','-t','-A'] + (['-f',str(file)] if file else ['-c',sql])
    r=subprocess.run(cmd, text=True,capture_output=True, timeout=120)
    if ok and r.returncode: raise RuntimeError(r.stderr)
    if not ok and (r.returncode==0 or expected not in r.stderr):raise RuntimeError('falha esperada não observada: '+r.stderr)
    return r.stdout

def tx(s): return 'BEGIN ISOLATION LEVEL SERIALIZABLE; '+s+'; COMMIT;'
def deny(label,sql,expected):psql(sql,ok=False,expected=expected);print('PASS',label,flush=True)
fixture='''
CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE TABLE public.collections(id text PRIMARY KEY,name text,is_active boolean NOT NULL DEFAULT true);
CREATE TABLE public.cards(id text PRIMARY KEY,collection_id text REFERENCES public.collections(id) ON UPDATE CASCADE,name text,is_active boolean NOT NULL DEFAULT true);
CREATE TABLE public.card_forms(id text PRIMARY KEY,card_id text NOT NULL REFERENCES public.cards(id) ON UPDATE CASCADE ON DELETE CASCADE,name text,is_active boolean NOT NULL DEFAULT true);
CREATE TABLE public.economy_ledger(id text PRIMARY KEY); INSERT INTO public.economy_ledger VALUES ('fixture');
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY; ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY; ALTER TABLE public.card_forms ENABLE ROW LEVEL SECURITY;
CREATE POLICY collections_public ON public.collections FOR SELECT TO anon,authenticated USING(is_active);
CREATE POLICY cards_public ON public.cards FOR SELECT TO anon,authenticated USING(is_active AND EXISTS (SELECT 1 FROM public.collections c WHERE c.id=cards.collection_id AND c.is_active));
GRANT SELECT ON public.collections,public.cards,public.card_forms TO anon,authenticated;
INSERT INTO public.collections(id,name) VALUES ('c1','C1'),('c2','C2');
INSERT INTO public.cards(id,collection_id,name) VALUES ('card1','c1','Card'),('orphan',NULL,'Orphan');
'''
psql(fixture);psql(file=MIG/'01_up.sql');psql(file=MIG/'02_validate.sql');print('PASS up + validate',flush=True)
# Hold SHARE UPDATE EXCLUSIVE; a concurrent index waits while a second connection reads.
locker=subprocess.Popen(['psql','-X','-v','ON_ERROR_STOP=1','-q','-c',"BEGIN; LOCK TABLE public.cards IN SHARE UPDATE EXCLUSIVE MODE; SELECT pg_sleep(1.2); COMMIT;"],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,text=True)
try:
    deadline=time.monotonic()+5
    while time.monotonic()<deadline:
        got=psql("SELECT EXISTS (SELECT 1 FROM pg_locks WHERE relation='public.cards'::regclass AND mode='ShareUpdateExclusiveLock' AND granted);")
        if 't' in got.splitlines():break
        time.sleep(.05)
    else:raise RuntimeError('lock de fixture não obtido')
    index=subprocess.Popen(['psql','-X','-v','ON_ERROR_STOP=1','-q','-f',str(MIG/'03_indexes_concurrently.sql')],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    start=time.monotonic();psql('SET statement_timeout = 800; SELECT count(*) FROM public.cards;');elapsed=time.monotonic()-start
    if elapsed>.8:raise RuntimeError('leitura bloqueada durante contenção de índice')
    out,err=index.communicate(timeout=60)
    if index.returncode:raise RuntimeError('índices concorrentes: '+err)
    if locker.wait(timeout=10):raise RuntimeError('lock fixture falhou')
    print('PASS índices CONCURRENTLY e leitura sob contenção',flush=True)
finally:
    if locker.poll() is None:locker.terminate();locker.wait()
psql(tx("""INSERT INTO public.publishers(id,name,kind,media_domain,slug) VALUES ('a','A','publisher','comics','a'),('b','B','publisher','comics','b'),('c','C','publisher','comics','c');
UPDATE public.publishers SET parent_publisher_id='a' WHERE id='b'; UPDATE public.publishers SET parent_publisher_id='b' WHERE id='c';
INSERT INTO public.universes(code,collection_id,name,continuity_kind) VALUES ('u1','c1','U1','MAIN'),('u2','c1','U2','ALTERNATE'),('u3','c1','U3','ALTERNATE'),('u4','c2','U4','MAIN');
UPDATE public.universes SET parent_universe_code='u1' WHERE code='u2'; UPDATE public.universes SET parent_universe_code='u2' WHERE code='u3';
INSERT INTO public.eras(code,collection_id,name) VALUES ('era1','c1','Era'); INSERT INTO public.multiverse_groups(id,canonical_name) VALUES ('g','G');
UPDATE public.collections SET default_universe_code='u1' WHERE id='c1'"""))
for label,sql,expected in [
 ('universo alheio',"UPDATE public.cards SET universe_code='u4' WHERE id='card1'",'foreign key'),
 ('ciclo editora direto',"UPDATE public.publishers SET parent_publisher_id='a' WHERE id='a'",'PUBLISHER_CYCLE'),
 ('ciclo editora indireto',"UPDATE public.publishers SET parent_publisher_id='c' WHERE id='a'",'PUBLISHER_CYCLE'),
 ('ciclo universo direto',"UPDATE public.universes SET parent_universe_code='u1' WHERE code='u1'",'UNIVERSE_CYCLE'),
 ('ciclo universo indireto',"UPDATE public.universes SET parent_universe_code='u3' WHERE code='u1'",'UNIVERSE_CYCLE'),
 ('era inexistente',"UPDATE public.cards SET era_code='bad' WHERE id='card1'",'foreign key'),
 ('grupo inexistente',"UPDATE public.cards SET multiverse_group_id='bad' WHERE id='card1'",'foreign key'),
 ('código sem coleção',"UPDATE public.cards SET era_code='era1' WHERE id='orphan'",'check constraint'),
 ('default alternativo',"UPDATE public.collections SET default_universe_code='u2' WHERE id='c1'",'INVALID_DEFAULT_UNIVERSE')]: deny(label,tx(sql),expected)
for role in ('anon','authenticated'):
    for table in ('publishers','universes','collection_publishers','eras','multiverse_groups'):
        psql(f'SET ROLE {role}; SELECT * FROM public.{table};')
        for op in ('INSERT INTO public.'+table+' DEFAULT VALUES','DELETE FROM public.'+table, 'UPDATE public.'+table+' SET '+{'publishers':'name','universes':'name','collection_publishers':'role','eras':'name','multiverse_groups':'canonical_name'}[table]+'=NULL'):
            deny(f'{role} {table}',f'SET ROLE {role}; {op};','permission denied')
psql("SET ROLE service_role; INSERT INTO public.multiverse_groups(id,canonical_name) VALUES ('service','Service');")
deny('down com dados', (MIG/'04_down.sql').read_text(), 'ROLLBACK_BLOCKED')
psql(tx("UPDATE public.collections SET default_universe_code=NULL; DELETE FROM public.multiverse_groups; DELETE FROM public.eras; DELETE FROM public.universes WHERE code IN ('u1','u2','u3','u4'); DELETE FROM public.publishers WHERE id IN ('a','b','c')"))
psql(file=MIG/'04_down.sql');psql(file=MIG/'01_up.sql');psql(file=MIG/'02_validate.sql');psql(file=MIG/'03_indexes_concurrently.sql');psql(file=MIG/'04_down.sql')
psql("DO $$ BEGIN IF (SELECT count(*) FROM public.economy_ledger) <> 1 THEN RAISE EXCEPTION 'fixture ledger alterado'; END IF; END $$;")
print('PASS down + reaplicação e ledger fixture',flush=True)
