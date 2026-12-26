# Pré-voo e estado operacional — 21/12/2026 UTC

Projeto `rrujnjraonckjdtpsfol`, SELECT somente leitura às 23:52 UTC. Nenhum DDL, seed ou alteração de flag executada. PostgreSQL respondeu `PostgreSQL 17.6 on aarch64-unknown-linux-gnu, compiled by gcc (GCC) 15.2.0, 64-bit` (painel do projeto: build `17.6.1.166`).

## Tipos e integridade

`collections.id text NOT NULL` é PK. `cards.id text NOT NULL` é PK; `cards.collection_id text NULL` referencia `collections(id) ON UPDATE CASCADE` (sem cláusula DELETE indicada). `card_forms.id text NOT NULL` é PK; `card_forms.card_id text NOT NULL` referencia `cards(id) ON UPDATE CASCADE ON DELETE CASCADE`. Isso coincide com os tipos assumidos pelo DDL e justifica o check para códigos com collection_id NULL. As consultas são pontuais, não snapshot consistente.

## RLS e grants observados

RLS habilitada e não forçada nas três tabelas. Em cada uma: políticas de SELECT público para `anon` e `authenticated` exigem registro ativo; cards exigem coleção ativa, formas exigem card e coleção ativos. Políticas separadas `*_admin_read_all`, `*_admin_insert`, `*_admin_update`, `*_admin_delete` usam `app_private.is_admin()` para authenticated.

`information_schema.role_table_grants` retornou, para **cada uma** das três tabelas e para **cada um** de `anon`, `authenticated`, `postgres`, `service_role`: `DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE`. RLS limita DML aplicável, mas **TRUNCATE não é coberto por RLS**; a exposição efetiva depende do acesso SQL e outros controles. A revisão de privilégios é recomendação de segurança separada e prioritária; nenhuma mudança foi feita. `anon` e `authenticated` não são superuser nem BYPASSRLS; `service_role` tem BYPASSRLS. Consulta de membros diretos desses três papéis retornou zero; não equivale a auditoria de todos os caminhos de acesso ou grants de coluna.

## Colisões pontuais

Consultas retornaram zero colisões para as cinco tabelas e os cinco índices explicitamente nomeados na proposta, índices gerados por suas PKs/uniques, seis colunas novas, constraints explicitamente nomeadas, cinco triggers e três funções propostas. Não se testou exaustivamente cada nome de constraint gerado implicitamente ou todos os grants default; pré-voo deve ser repetido imediatamente antes de qualquer eventual implantação. A compatibilidade estrutural detectada não autoriza implantação.

## Postgres descartável e Ben 10

O workflow manual/PR `catalog-multiverse-disposable.yml` provisiona PostgreSQL 17.6 e executa `tests/catalog_multiverse/run_postgres.py`. **Não foi executado** nesta sessão: não havia `psql`, servidor PostgreSQL ou Docker locais, e o workflow ainda não foi enviado nem disparado. Foram verificadas apenas sintaxe Python e recusa de execução sem configuração descartável. Os testes PGlite anteriores não validam índices concorrentes nem contenção real. O workflow precisa rodar e ser revisado antes de qualquer aprovação de migração.

Foram consultados todos os 63 cards e 69 formas de Ben 10 em seis SELECTs de até 25 linhas, sem truncamento. `ben10-132-inventario-parcial.json` é uma transcrição local das colunas selecionadas; as páginas são consultas independentes, não uma visão transacional. O cruzamento `ben10-cruzamento-parcial.json` identifica duas formas com vínculos esperados (isso não prova cânone), dez registros para revisão de possível conflito e os demais como ambíguos/não auditados. Nenhuma ausência canônica é declarada: fontes do adendo não foram verificadas independentemente. Não foram atribuídos publisher/universe/era sem fontes e não há seed.

O registro de 60 coleções está em `registry-publishers-universes-v1.json`: apenas IDs de coleção foram confrontados com SELECT atual; nomes vêm do checkpoint histórico e todos os mapeamentos de editoras/universos/eras continuam `NOT_AUDITED`. Validador local passou seus dois testes e não valida canonicidade. O pedido de mapeamento completo continua pendente; não há verificação de pesquisa que sustente preenchê-lo.

A inspeção de ACLs de tabela via `aclexplode` não encontrou grants diretos para `PUBLIC` nas três tabelas. Isso não elimina os grants diretos amplos para `anon` e `authenticated` observados acima, nem avalia todas as permissões de colunas ou rotas operacionais.

## Reexecução SELECT
As oito instruções SELECT de `00_preflight_readonly.sql` foram executadas separadamente pelo conector, sem transação comum. Confirmados tipos, restrições, RLS, políticas e grants anteriores; buscas dos nomes enumerados de objetos, colunas e funções não retornaram colisões. A lista de objetos é limitada aos nomes consultados e não prova ausência de todas as colisões. Nenhum SQL de escrita foi enviado.
