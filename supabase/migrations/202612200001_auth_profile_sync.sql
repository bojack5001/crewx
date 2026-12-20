-- ============================================================================
-- CREWX Platform — Migration 202612200001: Auth Profile Sync & Safe Signup Trigger
-- Non-destructive update to preserve all existing 28+ tables and production data.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
  meta_full_name text;
  meta_phone text;
  meta_city text;
BEGIN
  meta_full_name := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), '');
  meta_phone := NULLIF(TRIM(COALESCE(NEW.phone, NEW.raw_user_meta_data->>'phone', '')), '');
  meta_city := COALESCE(NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'city', '')), ''), 'Chennai');

  -- Insert or update base profile without failing on duplicate phone strings
  INSERT INTO public.profiles (id, email, phone, full_name, city, terms_accepted_at)
  VALUES (
    NEW.id,
    NEW.email,
    meta_phone,
    COALESCE(meta_full_name, ''),
    meta_city,
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    full_name = CASE
      WHEN public.profiles.full_name = '' AND EXCLUDED.full_name <> '' THEN EXCLUDED.full_name
      ELSE public.profiles.full_name
    END,
    city = COALESCE(public.profiles.city, EXCLUDED.city),
    updated_at = now();

  -- Public registration may ONLY assign 'client' or 'freelancer'
  requested_role := NEW.raw_user_meta_data->>'app_role';
  IF requested_role IN ('client', 'freelancer') THEN
    INSERT INTO public.user_roles (user_id, role, is_active)
    VALUES (NEW.id, requested_role::public.user_role, true)
    ON CONFLICT (user_id, role) DO NOTHING;

    -- Auto-provision starter role profile so dashboards load cleanly after signup
    IF requested_role = 'client' THEN
      INSERT INTO public.client_profiles (
        user_id,
        company_name,
        city,
        contact_person,
        contact_phone,
        contact_email,
        verification_status
      )
      VALUES (
        NEW.id,
        COALESCE(meta_full_name, 'My Event Company'),
        meta_city,
        COALESCE(meta_full_name, 'Event Client'),
        COALESCE(meta_phone, ''),
        NEW.email,
        'not_submitted'
      )
      ON CONFLICT (user_id) DO NOTHING;
    ELSIF requested_role = 'freelancer' THEN
      INSERT INTO public.freelancer_profiles (
        user_id,
        current_location,
        preferred_locations,
        verification_status,
        onboarding_stage,
        profile_completion_percent
      )
      VALUES (
        NEW.id,
        meta_city,
        ARRAY[meta_city]::text[],
        'not_submitted',
        'profile_pending',
        20
      )
      ON CONFLICT (user_id) DO NOTHING;
    END IF;
  END IF;

  RETURN NEW;
EXCEPTION
  -- Never block auth.users creation if a secondary profile constraint conflicts
  WHEN unique_violation THEN
    INSERT INTO public.profiles (id, email, full_name, city, terms_accepted_at)
    VALUES (NEW.id, NEW.email, COALESCE(meta_full_name, ''), meta_city, now())
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
