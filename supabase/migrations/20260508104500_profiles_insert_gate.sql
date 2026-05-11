-- =============================================================================
-- BreachGrid: prevent client-side registration from seeding privileged profiles
-- =============================================================================
-- Complements RLS policy "profiles_insert_trainee_only": even if policy is
-- temporarily disabled in a dev DB, this trigger keeps self-signup → trainee.
-- Service role / postgres SQL still bypasses this when auth.uid() is NULL.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.enforce_profile_insert_privilege_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF auth.uid() IS NOT NULL AND NEW.id = auth.uid() THEN
        IF NEW.role IS DISTINCT FROM 'trainee' THEN
            RAISE EXCEPTION 'Self-registration profile must declare role trainee only'
                USING ERRCODE = '42501';
        END IF;
        PERFORM 1
        FROM public.roles r
        WHERE r.id IS NOT DISTINCT FROM NEW.role_id AND r.name IS NOT DISTINCT FROM 'trainee';
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Self-registration profiles.role_id must reference roles.name = trainee'
                USING ERRCODE = '42501';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_insert_gate ON public.profiles;
CREATE TRIGGER trg_profiles_insert_gate
    BEFORE INSERT ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_profile_insert_privilege_rules();
