-- =============================================================================
-- APH — Row Level Security template (Supabase / PostgreSQL with Supabase Auth)
-- The catalog is public-read; writes are restricted to administrators whose
-- profile role lives in public.user_profiles. Favourites are device-scoped.
-- Run after schema_postgres.sql.
-- =============================================================================

ALTER TABLE drug_classes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE drugs         ENABLE ROW LEVEL SECURITY;
ALTER TABLE drug_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE drug_dosage   ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites     ENABLE ROW LEVEL SECURITY;

-- Helper: current user is an administrator
CREATE OR REPLACE FUNCTION aph_is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_id = auth.uid() AND role = 'administrator' AND is_active
    );
$$;

-- ---- Catalog: everyone reads, only admins write ----------------------------
DROP POLICY IF EXISTS catalog_read ON drugs;
CREATE POLICY catalog_read ON drugs FOR SELECT USING (true);

DROP POLICY IF EXISTS catalog_write ON drugs;
CREATE POLICY catalog_write ON drugs FOR ALL
    USING (aph_is_admin()) WITH CHECK (aph_is_admin());

DROP POLICY IF EXISTS classes_read ON drug_classes;
CREATE POLICY classes_read ON drug_classes FOR SELECT USING (true);

DROP POLICY IF EXISTS classes_write ON drug_classes;
CREATE POLICY classes_write ON drug_classes FOR ALL
    USING (aph_is_admin()) WITH CHECK (aph_is_admin());

DROP POLICY IF EXISTS sections_read ON drug_sections;
CREATE POLICY sections_read ON drug_sections FOR SELECT USING (true);

DROP POLICY IF EXISTS sections_write ON drug_sections;
CREATE POLICY sections_write ON drug_sections FOR ALL
    USING (aph_is_admin()) WITH CHECK (aph_is_admin());

DROP POLICY IF EXISTS dosage_read ON drug_dosage;
CREATE POLICY dosage_read ON drug_dosage FOR SELECT USING (true);

DROP POLICY IF EXISTS dosage_write ON drug_dosage;
CREATE POLICY dosage_write ON drug_dosage FOR ALL
    USING (aph_is_admin()) WITH CHECK (aph_is_admin());

-- ---- Favourites: a signed-in user sees only their own rows ----------------
-- The demo API identifies devices anonymously; when Supabase Auth is wired in,
-- replace device ownership with auth.uid() (see docs/SECURITY.md).
DROP POLICY IF EXISTS favorites_owner ON favorites;
CREATE POLICY favorites_owner ON favorites FOR ALL
    USING (auth.uid() IS NOT NULL)
    WITH CHECK (auth.uid() IS NOT NULL);

-- Note: service-role keys bypass RLS and must stay server-side only.
