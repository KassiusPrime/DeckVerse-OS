# Pré-voo ACL — projeto rrujnjraonckjdtpsfol

Relógio da sandbox indicou 2026-12-22 UTC durante a leitura; data sujeita à divergência com relógio de sessão; quatro SELECTs de `00_preflight_readonly.sql` executados separadamente pelo conector. **Não é snapshot transacional**. A primeira resposta (465 linhas) veio truncada; uma segunda consulta SELECT agrupou sem perda os mesmos campos por tabela/grantor/grantee/is_grantable e retornou 60 grupos completos. Uma consulta independente encontrou zero grants diretos para PUBLIC em tabelas `public` relkind r/p. Este arquivo registra os resultados em formato compacto expansível; não substitui pré-voo imediatamente anterior a eventual aplicação nem autoriza escrita.

## ACL integral de anon/authenticated nas 30 tabelas public

Para cada tabela abaixo existem exatamente dois grupos, um por grantee (`anon`, `authenticated`); em todos o grantor é `postgres` e `is_grantable=false`. Cada grupo possui os privilégios **DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE**, exceto `authenticated` nas cinco tabelas `admin_audit_log`, `economy_ledger`, `gacha_rolls`, `profiles`, `rosters`: nessas cinco o conjunto é somente **MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE**. Assim, os 60 grupos representam as 465 linhas e incluem os 180 grants de REFERENCES/TRIGGER/TRUNCATE. MAINTAIN é um achado adicional em PostgreSQL 17; avaliar impacto separadamente, não consta do up proposto.

1. acervo_import_items
2. acervo_import_jobs
3. admin_audit_log
4. boss_encounter_profiles
5. card_equipment
6. card_forms
7. cards
8. challenge_definitions
9. collections
10. daily_market_purchases
11. discord_deck_cards
12. discord_decks
13. economy_ledger
14. gacha_banner_state
15. gacha_banners
16. gacha_rolls
17. game_settings
18. gifts
19. market_listings
20. media_assets
21. mudae_imports
22. player_card_artwork
23. player_card_preferences
24. player_challenge_claims
25. player_collection_preferences
26. player_game_state
27. profiles
28. rosters
29. support_entries
30. trades

PUBLIC: nenhum grant direto encontrado nas tabelas públicas r/p. Não inclui views, privilégios em colunas, funções, owner, default privileges ou outros esquemas. Grants para outros grantees não são parte do SELECT original.

## Políticas das três tabelas

As 15 linhas do SELECT podem ser reconstruídas assim: para cada par tabela/prefixo (`collections`/`collections`, `cards`/`cards`, `card_forms`/`forms`), existem quatro policies para `{authenticated}`:
- `<prefix>_admin_delete`: DELETE, qual `app_private.is_admin()`, with_check NULL.
- `<prefix>_admin_insert`: INSERT, qual NULL, with_check `app_private.is_admin()`.
- `<prefix>_admin_read_all`: SELECT, qual `app_private.is_admin()`, with_check NULL.
- `<prefix>_admin_update`: UPDATE, qual e with_check `app_private.is_admin()`.

Também existem SELECT para `{anon,authenticated}`, with_check NULL:
- `collections_public_active_read`: qual `is_active`.
- `cards_public_active_read`: qual `(is_active AND (EXISTS ( SELECT 1 FROM collections c WHERE ((c.id = cards.collection_id) AND c.is_active))))`.
- `forms_public_active_read`: qual `(is_active AND (EXISTS ( SELECT 1 FROM (cards c JOIN collections col ON ((col.id = c.collection_id))) WHERE ((c.id = card_forms.card_id) AND c.is_active AND col.is_active))))`.

## Papéis

`anon` e `authenticated`: `rolbypassrls=false`, `rolsuper=false`.

## pg_auth_members completo (role → member)

```text
pg_read_all_settings → pg_monitor
pg_read_all_stats → pg_monitor
pg_stat_scan_tables → pg_monitor
pg_read_all_data → supabase_etl_admin
pg_read_all_data → supabase_read_only_user
anon → authenticator
authenticated → authenticator
service_role → authenticator
authenticator → supabase_storage_admin
anon → postgres
authenticated → postgres
service_role → postgres
authenticator → postgres
pg_monitor → postgres
pg_read_all_data → postgres
pg_signal_backend → postgres
pg_monitor → supabase_etl_admin
pg_monitor → supabase_read_only_user
pg_create_subscription → postgres
supabase_privileged_role → postgres
supabase_privileged_role → supabase_etl_admin
anon → supabase_realtime_admin
authenticated → supabase_realtime_admin
service_role → supabase_realtime_admin
```

Não infira privilégios efetivos apenas das ACLs: analisar herança, `SET ROLE`, ownership, definer, colunas e opções de memberships antes de mudança. Nenhum GRANT/REVOKE foi executado em produção.
