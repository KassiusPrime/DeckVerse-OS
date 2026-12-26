-- FAIL-CLOSED: restauração exige ACL anterior, grantor e grant option por grant.
DO $$ BEGIN RAISE EXCEPTION 'ROLLBACK_BLOCKED_REQUIRES_REVIEWED_ACL_SNAPSHOT'; END $$;
