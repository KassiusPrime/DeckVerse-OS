-- Somente SELECT; execução futura depende de autorização de leitura no alvo.
SELECT table_name,column_name,data_type,udt_name,is_nullable
FROM information_schema.columns WHERE table_schema='public' AND table_name IN ('collections','cards','card_forms') ORDER BY table_name,ordinal_position;
SELECT c.relname,con.conname,pg_get_constraintdef(con.oid) AS definition
FROM pg_constraint con JOIN pg_class c ON c.oid=con.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relname IN ('collections','cards','card_forms') ORDER BY c.relname,con.conname;
SELECT c.relname,c.relrowsecurity,c.relforcerowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relname IN ('collections','cards','card_forms');
SELECT tablename,policyname,roles,cmd,qual,with_check FROM pg_policies WHERE schemaname='public' AND tablename IN ('collections','cards','card_forms') ORDER BY tablename,policyname;
SELECT table_name,grantee,privilege_type FROM information_schema.role_table_grants WHERE table_schema='public' AND table_name IN ('collections','cards','card_forms') ORDER BY table_name,grantee,privilege_type;
SELECT n.nspname,c.relname,c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ('publishers','universes','collection_publishers','eras','multiverse_groups','idx_cards_universe_v1','idx_cards_publisher_v1','idx_cards_era_v1','idx_cards_multiverse_group_v1','idx_universes_alt_pub_v1');
SELECT table_name,column_name FROM information_schema.columns WHERE table_schema='public' AND ((table_name='collections' AND column_name IN ('primary_publisher_id','default_universe_code')) OR (table_name='cards' AND column_name IN ('publisher_id','universe_code','era_code','multiverse_group_id')));
SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname IN ('catalog_hierarchy_guard_v1','catalog_default_write_guard_v1','catalog_check_defaults_v1');
