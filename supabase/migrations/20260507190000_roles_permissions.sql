-- =============================================================================
-- BreachGrid: roles, permissions, role_permissions + profiles linkage + RLS
-- =============================================================================
-- Run via Supabase SQL editor or CLI. After migrate, seed super_admin manually:
--   UPDATE public.profiles SET role = 'super_admin', role_id = (
--     SELECT id FROM public.roles WHERE name = 'super_admin' LIMIT 1
--   ) WHERE email = 'you@example.com';
-- =============================================================================

-- --- Roles -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES public.roles (id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES public.permissions (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (role_id, permission_id)
);

CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON public.role_permissions (role_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role_id ON public.profiles (role_id);

-- --- Profiles -----------------------------------------------------------
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
    ALTER COLUMN role SET DEFAULT 'trainee';

UPDATE public.profiles SET role = 'trainee' WHERE role = 'student';

ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('trainee', 'admin', 'super_admin'));

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role_id UUID REFERENCES public.roles (id);

-- --- Helper functions (SECURITY DEFINER avoids RLS recursion) --------------

CREATE OR REPLACE FUNCTION public.is_super_admin(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = $1
          AND p.role = 'super_admin'
    );
$$;

CREATE OR REPLACE FUNCTION public.uid_has_permission(perm TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        CASE
            WHEN EXISTS (
                SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'super_admin'
            ) THEN TRUE
            ELSE EXISTS (
                SELECT 1
                FROM public.profiles pr
                JOIN public.role_permissions rp ON rp.role_id = pr.role_id
                JOIN public.permissions pem ON pem.id = rp.permission_id
                WHERE pr.id = auth.uid()
                  AND pem.name = perm
            )
        END;
$$;

REVOKE ALL ON FUNCTION public.is_super_admin(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin(UUID) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.uid_has_permission(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.uid_has_permission(TEXT) TO anon, authenticated, service_role;

-- --- Triggers ---------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.sync_profile_role_from_role_id()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    rname TEXT;
BEGIN
    IF NEW.role_id IS NULL THEN
        RETURN NEW;
    END IF;
    SELECT name INTO rname FROM public.roles WHERE id = NEW.role_id;
    IF rname IS NOT NULL THEN
        NEW.role := rname;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_sync_role ON public.profiles;
CREATE TRIGGER trg_profiles_sync_role
    BEFORE INSERT OR UPDATE OF role_id ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_profile_role_from_role_id();

CREATE OR REPLACE FUNCTION public.enforce_profile_role_change_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    super_count INTEGER;
BEGIN
    IF TG_OP <> 'UPDATE' THEN
        RETURN NEW;
    END IF;

    -- No one may change their own role / role linkage from the API layer.
    IF OLD.id IS NOT DISTINCT FROM auth.uid()
       AND (
           NEW.role IS DISTINCT FROM OLD.role
           OR NEW.role_id IS DISTINCT FROM OLD.role_id
       ) THEN
        RAISE EXCEPTION 'Cannot modify your own role'
            USING ERRCODE = '42501';
    END IF;

    -- Only an existing super_admin may assign the super_admin role through the API.
    IF OLD.role IS DISTINCT FROM 'super_admin'
       AND NEW.role = 'super_admin'
       AND NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'Cannot assign super_admin without existing super privileges'
            USING ERRCODE = '42501';
    END IF;

    -- Prevent removing the last super_admin (by role text or synced role row).
    IF OLD.role = 'super_admin'
       AND NEW.role IS DISTINCT FROM 'super_admin' THEN
        SELECT COUNT(*) INTO super_count FROM public.profiles WHERE role = 'super_admin';
        IF super_count <= 1 THEN
            RAISE EXCEPTION 'Cannot demote or remove the last super_admin';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_role_rules ON public.profiles;
CREATE TRIGGER trg_profiles_role_rules
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_profile_role_change_rules();

-- --- Seed roles & permissions -----------------------------------------------

INSERT INTO public.roles (name, description)
VALUES
    ('super_admin', 'Full system access'),
    ('admin', 'Instructor / grid operator'),
    ('trainee', 'Cyber trainee default role')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.permissions (name, description)
VALUES
    ('view_dashboard', 'Access trainee dashboard'),
    ('run_simulations', 'Launch attack simulations'),
    ('view_logs', 'View simulation and system logs'),
    ('take_quiz', 'Submit quizzes'),
    ('view_results', 'View own assessment results'),
    ('view_admin_dashboard', 'Administrative telemetry dashboard'),
    ('manage_users', 'Modify user assignments'),
    ('manage_roles', 'Modify role definitions'),
    ('manage_permissions', 'Grant or revoke capabilities'),
    ('view_all_trainee_progress', 'See all trainee progress'),
    ('delete_logs', 'Remove log entries'),
    ('export_reports', 'Export reports')
ON CONFLICT (name) DO NOTHING;

WITH r AS (
    SELECT id, name FROM public.roles
), p AS (
    SELECT id, name FROM public.permissions
)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM r
JOIN p ON p.name IN (
    'view_dashboard', 'run_simulations', 'view_logs',
    'take_quiz', 'view_results'
)
WHERE r.name = 'trainee'
ON CONFLICT (role_id, permission_id) DO NOTHING;

WITH r AS (
    SELECT id, name FROM public.roles
), p AS (
    SELECT id, name FROM public.permissions
)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM r
JOIN p ON p.name IN (
    'view_admin_dashboard', 'view_all_trainee_progress', 'view_logs', 'export_reports'
)
WHERE r.name = 'admin'
ON CONFLICT (role_id, permission_id) DO NOTHING;

WITH r AS (
    SELECT id, name FROM public.roles
), p AS (
    SELECT id, name FROM public.permissions
)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM r CROSS JOIN p
WHERE r.name = 'super_admin'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Backfill profiles.role_id from legacy textual role column
UPDATE public.profiles pf
SET role_id = r.id
FROM public.roles r
WHERE pf.role_id IS NULL
  AND pf.role = r.name;

UPDATE public.profiles pf
SET role_id = r.id
FROM public.roles r
WHERE pf.role_id IS NULL
  AND pf.role = 'trainee'
  AND r.name = 'trainee';

-- --- Row Level Security -----------------------------------------------------

ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop prior policies if re-run (migration idempotency in dev only)
DROP POLICY IF EXISTS "roles_select_anon_trainee_anchor" ON public.roles;
DROP POLICY IF EXISTS "roles_select_any" ON public.roles;
DROP POLICY IF EXISTS "roles_write_super" ON public.roles;

DROP POLICY IF EXISTS "permissions_select_any" ON public.permissions;
DROP POLICY IF EXISTS "permissions_write_super" ON public.permissions;

DROP POLICY IF EXISTS "role_permissions_select_any" ON public.role_permissions;
DROP POLICY IF EXISTS "role_permissions_write_super" ON public.role_permissions;

DROP POLICY IF EXISTS "profiles_insert_trainee_only" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_super_update_others" ON public.profiles;

CREATE POLICY "roles_select_anon_trainee_anchor" ON public.roles
    FOR SELECT TO anon USING (name = 'trainee');

CREATE POLICY "roles_select_any" ON public.roles
    FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "roles_write_super" ON public.roles FOR ALL TO authenticated
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

CREATE POLICY "permissions_select_any" ON public.permissions
    FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "permissions_write_super" ON public.permissions FOR ALL TO authenticated
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

CREATE POLICY "role_permissions_select_any" ON public.role_permissions
    FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "role_permissions_write_super" ON public.role_permissions FOR ALL TO authenticated
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

-- Registration: trainees only, role_id locked to trainee role
CREATE POLICY "profiles_insert_trainee_only" ON public.profiles
    FOR INSERT TO authenticated
    WITH CHECK (
        auth.uid() = id
        AND role = 'trainee'
        AND (
            SELECT r.name FROM public.roles r WHERE r.id = role_id LIMIT 1
        ) = 'trainee'
    );

CREATE POLICY "profiles_select" ON public.profiles
    FOR SELECT TO authenticated USING (
        id = auth.uid()
        OR public.is_super_admin()
        OR public.uid_has_permission('view_all_trainee_progress')
        OR public.uid_has_permission('manage_users')
        OR public.uid_has_permission('manage_roles')
        OR public.uid_has_permission('manage_permissions')
    );

CREATE POLICY "profiles_self_update" ON public.profiles
    FOR UPDATE TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_super_update_others" ON public.profiles
    FOR UPDATE TO authenticated
    USING (id <> auth.uid() AND public.is_super_admin())
    WITH CHECK (id <> auth.uid() AND public.is_super_admin());
