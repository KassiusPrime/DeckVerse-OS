// Banco descartável em memória: nunca aceita URL de banco externo.
import { PGlite } from '../../.cache/pgtest/node_modules/@electric-sql/pglite/dist/index.js';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const db = new PGlite();
const base='docs/migrations/catalog_multiverse_v1/';
const read = n => readFile(base+n,'utf8');
const ok = async (name, sql) => { await db.exec(sql); console.log('PASS',name); };
const denied = async (name, sql, pattern) => {
  try { await db.exec(sql); assert.fail(`deveria falhar: ${name}`); }
  catch(e) { if (e.code==='ERR_ASSERTION' || !pattern.test(e.message)) throw e; console.log('PASS',name); }
};
try {
 await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
 CREATE TABLE public.collections(id text PRIMARY KEY,name text,is_active boolean NOT NULL DEFAULT true);
 CREATE TABLE public.cards(id text PRIMARY KEY,collection_id text REFERENCES public.collections(id),name text,is_active boolean NOT NULL DEFAULT true);
 CREATE TABLE public.card_forms(id text PRIMARY KEY,card_id text REFERENCES public.cards(id),name text,is_active boolean NOT NULL DEFAULT true);
 CREATE TABLE public.economy_ledger(id text PRIMARY KEY); INSERT INTO public.economy_ledger VALUES ('preserve');
 ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY; ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;
 CREATE POLICY collections_public ON public.collections FOR SELECT TO anon,authenticated USING(is_active);
 CREATE POLICY cards_public ON public.cards FOR SELECT TO anon,authenticated USING(is_active AND EXISTS(SELECT 1 FROM public.collections c WHERE c.id=collection_id AND c.is_active));
 GRANT SELECT ON public.collections,public.cards TO anon,authenticated;
 INSERT INTO public.collections(id,name) VALUES ('c1','C1'),('c2','C2');
 INSERT INTO public.cards(id,collection_id,name) VALUES ('card1','c1','Card'),('orphan',NULL,'Orphan');`);
 await ok('up',await read('01_up.sql'));
 await ok('validate',await read('02_validate.sql'));
 // PGlite usa um único backend; não confirma concorrência/locks reais de índice.
 for(const statement of (await read('03_indexes_concurrently.sql')).split(';').map(x=>x.trim()).filter(Boolean)) await db.exec(statement.replace('CREATE INDEX CONCURRENTLY', 'CREATE INDEX')+';');
 console.log('PASS índices sem CONCURRENTLY no PGlite (concorrência não validada)');
 const tx = sql => `BEGIN ISOLATION LEVEL SERIALIZABLE; ${sql}; COMMIT;`;
 await ok('dados de referência',tx(`INSERT INTO public.publishers(id,name,kind,media_domain,slug) VALUES ('a','A','publisher','comics','a'),('b','B','publisher','comics','b'),('c','C','publisher','comics','c');
 UPDATE public.publishers SET parent_publisher_id='a' WHERE id='b'; UPDATE public.publishers SET parent_publisher_id='b' WHERE id='c';
 INSERT INTO public.universes(code,collection_id,name,continuity_kind) VALUES ('u1','c1','U1','MAIN'),('u2','c1','U2','ALTERNATE'),('u3','c1','U3','ALTERNATE'),('u4','c2','U4','MAIN'),('anth','c2','Anth','ANTHOLOGY_ENTRY');
 UPDATE public.universes SET parent_universe_code='u1' WHERE code='u2'; UPDATE public.universes SET parent_universe_code='u2' WHERE code='u3';
 INSERT INTO public.eras(code,collection_id,name) VALUES ('era1','c1','Era'); INSERT INTO public.multiverse_groups(id,canonical_name) VALUES ('group1','Group');
 UPDATE public.collections SET default_universe_code='u1' WHERE id='c1'; UPDATE public.collections SET default_universe_code='anth' WHERE id='c2'`));
 async function txDenied(name,sql,pattern) { await denied(name,`BEGIN ISOLATION LEVEL SERIALIZABLE; ${sql}; COMMIT;`,pattern); await db.exec('ROLLBACK;'); }
 await txDenied('universo outra coleção',"UPDATE public.cards SET universe_code='u4' WHERE id='card1'",/foreign key/i);
 await txDenied('ciclo editora direto',"UPDATE public.publishers SET parent_publisher_id='a' WHERE id='a'",/CYCLE|check constraint/i);
 await txDenied('ciclo editora indireto',"UPDATE public.publishers SET parent_publisher_id='c' WHERE id='a'",/PUBLISHER_CYCLE/);
 await txDenied('ciclo universo direto',"UPDATE public.universes SET parent_universe_code='u1' WHERE code='u1'",/CYCLE|check constraint/i);
 await txDenied('ciclo universo indireto',"UPDATE public.universes SET parent_universe_code='u3' WHERE code='u1'",/UNIVERSE_CYCLE/);
 await txDenied('pai universo em outra coleção',"UPDATE public.universes SET parent_universe_code='u4' WHERE code='u1'",/foreign key/i);
 await txDenied('era não registrada',"UPDATE public.cards SET era_code='invalid' WHERE id='card1'",/foreign key/i);
 await txDenied('grupo não registrado',"UPDATE public.cards SET multiverse_group_id='invalid' WHERE id='card1'",/foreign key/i);
 await txDenied('código sem coleção',"UPDATE public.cards SET universe_code='u1' WHERE id='orphan'",/check constraint/i);
 await txDenied('default não é MAIN ou antologia',"UPDATE public.collections SET default_universe_code='u2' WHERE id='c1'",/INVALID_DEFAULT_UNIVERSE/);
 await txDenied('desativar universo default',"UPDATE public.universes SET is_active=false WHERE code='u1'",/INVALID_DEFAULT_UNIVERSE/);
 await ok('default diferido na mesma transação',tx(`INSERT INTO public.collections(id,name,default_universe_code) VALUES ('c3','C3','u5'); INSERT INTO public.universes(code,collection_id,name,continuity_kind) VALUES ('u5','c3','U5','MAIN')`));
 await ok('ocultar entradas inativas',tx(`UPDATE public.publishers SET is_active=false WHERE id='c'; UPDATE public.universes SET is_active=false WHERE code='u3'; UPDATE public.collections SET is_active=false WHERE id='c2'`));
 for (const role of ['anon','authenticated']) {
   await db.exec(`SET ROLE ${role};`);
   let result=await db.query('SELECT id FROM public.publishers ORDER BY id');assert.equal(result.rows.length,2);
   result=await db.query('SELECT code FROM public.universes ORDER BY code');assert.deepEqual(result.rows.map(r=>r.code),['u1','u2','u5']);
   result=await db.query('SELECT id FROM public.collections');assert.equal(result.rows.length,2);
   for (const table of ['publishers','universes','collection_publishers','eras','multiverse_groups']) {
     await db.query(`SELECT * FROM public.${table}`);
     for (const sql of [`INSERT INTO public.${table} DEFAULT VALUES`, `UPDATE public.${table} SET ${table==='publishers'?'name':table==='universes'?'name':table==='collection_publishers'?'role':table==='eras'?'name':'canonical_name'} = NULL`, `DELETE FROM public.${table}`])
       await denied(`escrita negada ${role} ${table}`,sql,/permission denied/i);
   }
   console.log('PASS leitura filtrada',role);
   await db.exec('RESET ROLE;');
 }
 await db.exec("SET ROLE service_role; INSERT INTO public.multiverse_groups(id,canonical_name) VALUES ('service','Service'); RESET ROLE;");
 console.log('PASS escrita service_role em fixture com BYPASSRLS');
 await denied('rollback com dados bloqueado',await read('04_down.sql'),/ROLLBACK_BLOCKED/); await db.exec('ROLLBACK;');
 await ok('remover somente dados de fixture',tx(`UPDATE public.collections SET default_universe_code=NULL;
 DELETE FROM public.multiverse_groups; DELETE FROM public.eras; DELETE FROM public.universes WHERE code IN ('u3','u2','u1','u4','anth','u5');
 DELETE FROM public.publishers WHERE id IN ('c','b','a')`));
 await ok('down',await read('04_down.sql'));
 assert.equal((await db.query('SELECT count(*)::int AS n FROM public.economy_ledger')).rows[0].n,1);
 await ok('reaplicação limpa',await read('01_up.sql'));
 await ok('validação reaplicada',await read('02_validate.sql'));
 await ok('down novamente',await read('04_down.sql'));
 console.log('TESTS PASS; fixture descartável, economia preservada.');
} finally { await db.close(); }
