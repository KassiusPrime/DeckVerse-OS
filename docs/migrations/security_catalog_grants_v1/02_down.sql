-- FAIL-CLOSED: restauração exige ACL completo anterior, grantor e grant option.
-- Gerar GRANTs exatos a partir do pré-voo salvo e revisão/aprovação separada.
DO $$ BEGIN RAISE EXCEPTION 'ROLLBACK_BLOCKED_REQUIRES_REVIEWED_ACL_SNAPSHOT'; END $$;
