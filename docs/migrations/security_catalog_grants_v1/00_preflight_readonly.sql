-- Executar como papel que enxerga todos os ACLs. Guardar resultado, grantor e grant option para rollback revisado.
SELECT n.nspname,c.relname,pg_get_userbyid(a.grantor) AS grantor,CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END AS grantee,a.privilege_type,a.is_grantable
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace CROSS JOIN LATERAL aclexplode(COALESCE(c.relacl,acldefault('r',c.relowner))) a
WHERE n.nspname='public' AND c.relkind IN ('r','p') AND (a.grantee=0 OR pg_get_userbyid(a.grantee) IN ('anon','authenticated'))
ORDER BY c.relname,grantee,a.privilege_type,grantor;
SELECT tablename,policyname,roles,cmd,qual,with_check FROM pg_policies WHERE schemaname='public' AND tablename IN ('collections','cards','card_forms') ORDER BY tablename,policyname;
SELECT rolname,rolbypassrls,rolsuper FROM pg_roles WHERE rolname IN ('anon','authenticated');
SELECT pg_get_userbyid(roleid) AS role,pg_get_userbyid(member) AS member FROM pg_auth_members;
