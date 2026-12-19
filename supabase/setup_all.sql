-- ============================================================================
-- CREWX Platform â€” Migration 0001: Authentication, RBAC & User Profiles
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom enums
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM (
    'super_admin',
    'admin',
    'finance_admin',
    'operations_manager',
    'operations_executive',
    'support_executive',
    'client',
    'freelancer'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.verification_status AS ENUM (
    'not_submitted',
    'pending',
    'under_review',
    'verified',
    'rejected',
    'suspended'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. profiles (never stores passwords; linked 1:1 to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE,
  phone text UNIQUE,
  full_name text NOT NULL DEFAULT '',
  avatar_url text,
  city text DEFAULT 'Chennai',
  is_active boolean NOT NULL DEFAULT true,
  is_suspended boolean NOT NULL DEFAULT false,
  terms_accepted_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. role_permissions (canonical RBAC matrix)
CREATE TABLE IF NOT EXISTS public.role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.user_role NOT NULL,
  permission text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (role, permission)
);

-- 3. user_roles (authoritative role assignments)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.user_role NOT NULL,
  assigned_by uuid REFERENCES public.profiles(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

-- 4. client_profiles
CREATE TABLE IF NOT EXISTS public.client_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  company_type text,
  gstin text,
  pan_number text,
  billing_address text,
  city text NOT NULL DEFAULT 'Chennai',
  state text NOT NULL DEFAULT 'Tamil Nadu',
  contact_person text NOT NULL,
  contact_phone text NOT NULL,
  contact_email text,
  verification_status public.verification_status NOT NULL DEFAULT 'not_submitted',
  is_flagged boolean NOT NULL DEFAULT false,
  flag_reason text,
  subscription_tier text NOT NULL DEFAULT 'starter',
  rating_avg numeric(3,2) NOT NULL DEFAULT 0.00,
  total_events_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_client_profiles_city ON public.client_profiles(city);
CREATE INDEX IF NOT EXISTS idx_client_profiles_verification ON public.client_profiles(verification_status);

-- 5. freelancer_profiles
CREATE TABLE IF NOT EXISTS public.freelancer_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  date_of_birth date,
  gender text,
  current_location text NOT NULL DEFAULT 'Chennai',
  preferred_locations text[] NOT NULL DEFAULT ARRAY['Chennai']::text[],
  languages text[] NOT NULL DEFAULT ARRAY['English', 'Tamil']::text[],
  education text,
  experience_years numeric(4,1) NOT NULL DEFAULT 0.0,
  experience_summary text,
  skills text[] NOT NULL DEFAULT ARRAY[]::text[],
  emergency_contact_name text,
  emergency_contact_phone text,
  payout_account_holder text,
  payout_bank_name text,
  payout_account_last4 text,
  payout_account_encrypted text,
  payout_ifsc text,
  payout_upi_id text,
  verification_status public.verification_status NOT NULL DEFAULT 'not_submitted',
  onboarding_stage text NOT NULL DEFAULT 'profile_pending',
  profile_completion_percent integer NOT NULL DEFAULT 0 CHECK (profile_completion_percent BETWEEN 0 AND 100),
  rating_avg numeric(3,2) NOT NULL DEFAULT 0.00,
  completed_assignments_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_freelancer_profiles_location ON public.freelancer_profiles(current_location);
CREATE INDEX IF NOT EXISTS idx_freelancer_profiles_verification ON public.freelancer_profiles(verification_status);
CREATE INDEX IF NOT EXISTS idx_freelancer_profiles_skills ON public.freelancer_profiles USING GIN(skills);

-- 6. company_documents (stored in private bucket; accessed via signed URLs)
CREATE TABLE IF NOT EXISTS public.company_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.client_profiles(id) ON DELETE CASCADE,
  document_type text NOT NULL, -- 'gst_certificate', 'incorporation_cert', 'pan_card', 'auth_letter'
  storage_path text NOT NULL,
  file_name text NOT NULL,
  mime_type text,
  verification_status public.verification_status NOT NULL DEFAULT 'pending',
  reviewed_by uuid REFERENCES public.profiles(id),
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. freelancer_documents (stored in private bucket; accessed via signed URLs)
CREATE TABLE IF NOT EXISTS public.freelancer_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE CASCADE,
  document_type text NOT NULL, -- 'aadhaar_front', 'aadhaar_back', 'pan_card', 'selfie', 'bank_proof'
  storage_path text NOT NULL,
  file_name text NOT NULL,
  mime_type text,
  verification_status public.verification_status NOT NULL DEFAULT 'pending',
  reviewed_by uuid REFERENCES public.profiles(id),
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. verification_records (complete verification audit trail)
CREATE TABLE IF NOT EXISTS public.verification_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_type text NOT NULL CHECK (subject_type IN ('client', 'freelancer')),
  subject_id uuid NOT NULL,
  previous_status public.verification_status,
  new_status public.verification_status NOT NULL,
  remarks text,
  escalated_to_admin boolean NOT NULL DEFAULT false,
  reviewed_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- Helper security functions (SECURITY DEFINER, safe search_path)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.auth_has_role(allowed_roles public.user_role[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.is_active = true
      AND p.is_active = true
      AND p.is_suspended = false
      AND ur.role = ANY(allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.auth_has_permission(required_permission text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON rp.role = ur.role
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.is_active = true
      AND p.is_active = true
      AND p.is_suspended = false
      AND rp.permission = required_permission
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_finance()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.auth_has_role(ARRAY['super_admin', 'admin', 'finance_admin']::public.user_role[]);
$$;

CREATE OR REPLACE FUNCTION public.is_operations_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.auth_has_role(ARRAY[
    'super_admin',
    'admin',
    'operations_manager',
    'operations_executive',
    'support_executive'
  ]::public.user_role[]);
$$;

-- Updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_client_profiles_updated_at BEFORE UPDATE ON public.client_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_freelancer_profiles_updated_at BEFORE UPDATE ON public.freelancer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent users from escalating their own role
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow postgres/service_role migrations and seeds
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF NOT public.auth_has_role(ARRAY['super_admin', 'admin']::public.user_role[]) THEN
    -- Self-registration only allowed for 'client' or 'freelancer' on one's own user_id
    IF NEW.user_id <> auth.uid() OR NEW.role NOT IN ('client', 'freelancer') THEN
      RAISE EXCEPTION 'Insufficient privileges to assign role %', NEW.role;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_role_self_escalation
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();

-- Auto-create profile row on auth.users creation
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
BEGIN
  INSERT INTO public.profiles (id, email, phone, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.phone,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;

  requested_role := NEW.raw_user_meta_data->>'app_role';
  IF requested_role IN ('client', 'freelancer') THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, requested_role::public.user_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Seed canonical role_permissions matrix
INSERT INTO public.role_permissions (role, permission, description) VALUES
  ('super_admin', 'users.read', 'View all users'),
  ('super_admin', 'users.write', 'Create and edit users'),
  ('super_admin', 'users.suspend', 'Suspend or activate users'),
  ('super_admin', 'roles.assign', 'Assign roles and permissions'),
  ('super_admin', 'clients.read', 'View client profiles'),
  ('super_admin', 'clients.verify', 'Verify client accounts'),
  ('super_admin', 'clients.flag', 'Flag suspicious clients'),
  ('super_admin', 'freelancers.read', 'View freelancer profiles'),
  ('super_admin', 'freelancers.verify', 'Verify freelancer accounts'),
  ('super_admin', 'events.read', 'View all events'),
  ('super_admin', 'events.write', 'Edit events'),
  ('super_admin', 'events.approve', 'Approve events'),
  ('super_admin', 'recruitment.manage', 'Manage recruitment workflows'),
  ('super_admin', 'attendance.verify', 'Verify attendance'),
  ('super_admin', 'support.manage', 'Manage support tickets'),
  ('super_admin', 'support.escalate', 'Escalate support tickets'),
  ('super_admin', 'commission.read', 'View commission configuration'),
  ('super_admin', 'commission.write', 'Edit commission configuration'),
  ('super_admin', 'commission.approve', 'Approve commission changes'),
  ('super_admin', 'financials.read', 'View financial ledger and payments'),
  ('super_admin', 'financials.reconcile', 'Reconcile financial records'),
  ('super_admin', 'payouts.read', 'View worker payouts'),
  ('super_admin', 'payouts.approve', 'Approve worker payouts'),
  ('super_admin', 'payouts.process', 'Dispatch worker payouts'),
  ('super_admin', 'subscriptions.manage', 'Manage subscription plans'),
  ('super_admin', 'ads.manage', 'Manage advertisements'),
  ('super_admin', 'reports.operations', 'View operations reports'),
  ('super_admin', 'reports.financial', 'View financial reports'),
  ('super_admin', 'audit.read', 'View audit logs'),
  ('super_admin', 'settings.manage', 'Manage system settings'),

  ('admin', 'users.read', 'View all users'),
  ('admin', 'users.write', 'Create and edit users'),
  ('admin', 'users.suspend', 'Suspend or activate users'),
  ('admin', 'roles.assign', 'Assign non-super-admin roles'),
  ('admin', 'clients.read', 'View client profiles'),
  ('admin', 'clients.verify', 'Verify client accounts'),
  ('admin', 'clients.flag', 'Flag suspicious clients'),
  ('admin', 'freelancers.read', 'View freelancer profiles'),
  ('admin', 'freelancers.verify', 'Verify freelancer accounts'),
  ('admin', 'events.read', 'View all events'),
  ('admin', 'events.write', 'Edit events'),
  ('admin', 'events.approve', 'Approve events'),
  ('admin', 'recruitment.manage', 'Manage recruitment workflows'),
  ('admin', 'attendance.verify', 'Verify attendance'),
  ('admin', 'support.manage', 'Manage support tickets'),
  ('admin', 'commission.read', 'View commission rules'),
  ('admin', 'commission.write', 'Edit commission rules'),
  ('admin', 'commission.approve', 'Approve commission rules'),
  ('admin', 'financials.read', 'View financial records'),
  ('admin', 'payouts.read', 'View worker payouts'),
  ('admin', 'payouts.approve', 'Approve worker payouts'),
  ('admin', 'subscriptions.manage', 'Manage subscription plans'),
  ('admin', 'ads.manage', 'Manage advertisements'),
  ('admin', 'reports.operations', 'View operations reports'),
  ('admin', 'reports.financial', 'View financial reports'),
  ('admin', 'audit.read', 'View audit logs'),

  ('finance_admin', 'clients.read', 'View client profiles'),
  ('finance_admin', 'freelancers.read', 'View freelancer profiles'),
  ('finance_admin', 'events.read', 'View events'),
  ('finance_admin', 'commission.read', 'View commission configuration'),
  ('finance_admin', 'commission.write', 'Edit commission configuration'),
  ('finance_admin', 'commission.approve', 'Approve commission changes'),
  ('finance_admin', 'financials.read', 'View financial ledger and payments'),
  ('finance_admin', 'financials.reconcile', 'Reconcile financial records'),
  ('finance_admin', 'payouts.read', 'View worker payouts'),
  ('finance_admin', 'payouts.approve', 'Approve worker payouts'),
  ('finance_admin', 'payouts.process', 'Dispatch worker payouts'),
  ('finance_admin', 'subscriptions.manage', 'Manage subscription billing'),
  ('finance_admin', 'reports.financial', 'Export financial reports'),
  ('finance_admin', 'audit.read', 'View financial audit logs'),

  ('operations_manager', 'clients.read', 'View clients'),
  ('operations_manager', 'clients.verify', 'Verify clients'),
  ('operations_manager', 'clients.flag', 'Flag clients'),
  ('operations_manager', 'freelancers.read', 'View freelancers'),
  ('operations_manager', 'freelancers.verify', 'Verify freelancers'),
  ('operations_manager', 'events.read', 'View events'),
  ('operations_manager', 'events.write', 'Update event operations'),
  ('operations_manager', 'events.approve', 'Approve event deployment'),
  ('operations_manager', 'recruitment.manage', 'Manage recruitment & shortlists'),
  ('operations_manager', 'attendance.verify', 'Verify attendance'),
  ('operations_manager', 'support.manage', 'Manage support tickets'),
  ('operations_manager', 'support.escalate', 'Escalate to admin'),
  ('operations_manager', 'reports.operations', 'View operations reports'),

  ('operations_executive', 'clients.read', 'View clients'),
  ('operations_executive', 'clients.flag', 'Flag suspicious accounts'),
  ('operations_executive', 'freelancers.read', 'View freelancers'),
  ('operations_executive', 'freelancers.verify', 'Review worker verification'),
  ('operations_executive', 'events.read', 'View events'),
  ('operations_executive', 'recruitment.manage', 'Shortlist and coordinate recruitment'),
  ('operations_executive', 'attendance.verify', 'Monitor and verify attendance'),
  ('operations_executive', 'support.manage', 'Handle support tickets'),
  ('operations_executive', 'support.escalate', 'Escalate tickets to admin'),
  ('operations_executive', 'reports.operations', 'View operations reports'),

  ('support_executive', 'clients.read', 'View clients'),
  ('support_executive', 'freelancers.read', 'View freelancers'),
  ('support_executive', 'events.read', 'View events'),
  ('support_executive', 'support.manage', 'Handle support tickets'),
  ('support_executive', 'support.escalate', 'Escalate support tickets')
ON CONFLICT (role, permission) DO NOTHING;


-- ============================================================================
-- CREWX Platform â€” Migration 0002: Events, Recruitment, Bookings & Attendance
-- ============================================================================

DO $$ BEGIN
  CREATE TYPE public.recruitment_mode AS ENUM ('direct_selection', 'crewx_assisted');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.event_status AS ENUM (
    'draft',
    'pending_quotation',
    'quotation_sent',
    'confirmed',
    'recruiting',
    'in_progress',
    'completed',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.application_status AS ENUM (
    'applied',
    'under_review',
    'shortlisted',
    'selected',
    'rejected',
    'withdrawn'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.booking_status AS ENUM (
    'pending_confirmation',
    'confirmed',
    'in_progress',
    'completed',
    'cancelled',
    'disputed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.booking_worker_status AS ENUM (
    'offered',
    'accepted',
    'declined',
    'checked_in',
    'checked_out',
    'completed',
    'no_show',
    'replaced',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.attendance_status AS ENUM (
    'scheduled',
    'checked_in',
    'late',
    'absent',
    'checked_out',
    'verified',
    'discrepancy'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 9. event_categories (16 canonical categories)
CREATE TABLE IF NOT EXISTS public.event_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL UNIQUE,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.event_categories (slug, name, display_order) VALUES
  ('corporate_events', 'Corporate Events', 1),
  ('weddings', 'Weddings', 2),
  ('music_events', 'Music Events', 3),
  ('dance_events', 'Dance Events', 4),
  ('comedy_shows', 'Comedy Shows', 5),
  ('sports_events', 'Sports Events', 6),
  ('cricket_events', 'Cricket Events', 7),
  ('football_events', 'Football Events', 8),
  ('college_events', 'College Events', 9),
  ('exhibitions', 'Exhibitions', 10),
  ('brand_promotions', 'Brand Promotions', 11),
  ('product_launches', 'Product Launches', 12),
  ('gaming_events', 'Gaming Events', 13),
  ('indoor_events', 'Indoor Events', 14),
  ('outdoor_events', 'Outdoor Events', 15),
  ('other_events', 'Other Events', 16)
ON CONFLICT (slug) DO NOTHING;

-- 10. events
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.client_profiles(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.event_categories(id),
  title text NOT NULL,
  description text,
  city text NOT NULL DEFAULT 'Chennai',
  venue_name text NOT NULL,
  full_address text NOT NULL,
  latitude numeric(10,7),
  longitude numeric(10,7),
  google_maps_url text,
  event_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  poster_url text,
  client_instructions text,
  recruitment_mode public.recruitment_mode NOT NULL DEFAULT 'crewx_assisted',
  status public.event_status NOT NULL DEFAULT 'draft',
  is_urgent boolean NOT NULL DEFAULT false,
  approved_by uuid REFERENCES public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_client ON public.events(client_id);
CREATE INDEX IF NOT EXISTS idx_events_city_date ON public.events(city, event_date);
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events(status);

-- 11. event_requirements (1 event -> many manpower requirements)
CREATE TABLE IF NOT EXISTS public.event_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  job_role text NOT NULL,
  quantity_required integer NOT NULL CHECK (quantity_required > 0),
  quantity_filled integer NOT NULL DEFAULT 0 CHECK (quantity_filled >= 0),
  gender_eligibility text DEFAULT 'any' CHECK (gender_eligibility IN ('any', 'female_only', 'male_only')),
  gender_justification text,
  required_skills text[] NOT NULL DEFAULT ARRAY[]::text[],
  min_experience_years numeric(4,1) NOT NULL DEFAULT 0.0,
  languages_required text[] NOT NULL DEFAULT ARRAY[]::text[],
  min_age integer CHECK (min_age IS NULL OR min_age >= 18),
  max_age integer CHECK (max_age IS NULL OR max_age <= 70),
  dress_code text,
  working_hours numeric(4,1) NOT NULL CHECK (working_hours > 0 AND working_hours <= 24),
  break_details text,
  worker_payout_per_person numeric(12,2) NOT NULL CHECK (worker_payout_per_person > 0),
  transport_provided boolean NOT NULL DEFAULT false,
  transport_details text,
  food_provided boolean NOT NULL DEFAULT false,
  food_details text,
  accommodation_provided boolean NOT NULL DEFAULT false,
  accommodation_details text,
  special_instructions text,
  recruitment_mode public.recruitment_mode NOT NULL DEFAULT 'crewx_assisted',
  application_deadline timestamptz,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'shortlisting', 'filled', 'closed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_gender_justification CHECK (
    gender_eligibility = 'any' OR (gender_justification IS NOT NULL AND char_length(trim(gender_justification)) >= 10)
  )
);

CREATE INDEX IF NOT EXISTS idx_event_req_event ON public.event_requirements(event_id);
CREATE INDEX IF NOT EXISTS idx_event_req_status ON public.event_requirements(status);

-- 12. job_applications (1 requirement -> many applications; 1 worker -> many applications)
CREATE TABLE IF NOT EXISTS public.job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requirement_id uuid NOT NULL REFERENCES public.event_requirements(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE CASCADE,
  status public.application_status NOT NULL DEFAULT 'applied',
  cover_note text,
  reviewed_by uuid REFERENCES public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (requirement_id, freelancer_id)
);

CREATE INDEX IF NOT EXISTS idx_job_apps_freelancer ON public.job_applications(freelancer_id);
CREATE INDEX IF NOT EXISTS idx_job_apps_requirement ON public.job_applications(requirement_id);
CREATE INDEX IF NOT EXISTS idx_job_apps_status ON public.job_applications(status);

-- 13. shortlists
CREATE TABLE IF NOT EXISTS public.shortlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requirement_id uuid NOT NULL REFERENCES public.event_requirements(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE CASCADE,
  shortlisted_by uuid NOT NULL REFERENCES public.profiles(id),
  notes text,
  client_approved boolean,
  client_reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (requirement_id, freelancer_id)
);

-- 14. bookings (1 event -> many bookings; quotation_id linked in migration 0003)
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.client_profiles(id) ON DELETE CASCADE,
  quotation_id uuid,
  booking_code text NOT NULL UNIQUE,
  status public.booking_status NOT NULL DEFAULT 'pending_confirmation',
  recruitment_mode public.recruitment_mode NOT NULL,
  cancellation_reason text,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_event ON public.bookings(event_id);
CREATE INDEX IF NOT EXISTS idx_bookings_client ON public.bookings(client_id);

-- 15. booking_workers (1 booking -> many workers; 1 worker -> many bookings)
CREATE TABLE IF NOT EXISTS public.booking_workers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  requirement_id uuid NOT NULL REFERENCES public.event_requirements(id) ON DELETE CASCADE,
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE CASCADE,
  agreed_worker_payout numeric(12,2) NOT NULL CHECK (agreed_worker_payout > 0),
  status public.booking_worker_status NOT NULL DEFAULT 'offered',
  reporting_location text,
  reporting_time time,
  coordinator_name text,
  coordinator_phone text,
  checkin_otp text DEFAULT lpad((floor(random() * 1000000))::int::text, 6, '0'),
  replacement_requested boolean NOT NULL DEFAULT false,
  replacement_reason text,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (booking_id, requirement_id, freelancer_id)
);

CREATE INDEX IF NOT EXISTS idx_booking_workers_freelancer ON public.booking_workers(freelancer_id);
CREATE INDEX IF NOT EXISTS idx_booking_workers_booking ON public.booking_workers(booking_id);

-- 16. worker_availability
CREATE TABLE IF NOT EXISTS public.worker_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE CASCADE,
  available_date date NOT NULL,
  is_available boolean NOT NULL DEFAULT true,
  start_time time NOT NULL DEFAULT '00:00',
  end_time time NOT NULL DEFAULT '23:59',
  preferred_city text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (freelancer_id, available_date)
);

-- 17. attendance_records
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_worker_id uuid NOT NULL UNIQUE REFERENCES public.booking_workers(id) ON DELETE CASCADE,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE CASCADE,
  status public.attendance_status NOT NULL DEFAULT 'scheduled',
  check_in_at timestamptz,
  check_in_method text CHECK (check_in_method IN ('otp', 'qr', 'ops_manual')),
  check_in_lat numeric(10,7),
  check_in_lng numeric(10,7),
  check_out_at timestamptz,
  verified_by uuid REFERENCES public.profiles(id),
  verified_at timestamptz,
  discrepancy_notes text,
  correction_requested boolean NOT NULL DEFAULT false,
  correction_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_attendance_event ON public.attendance_records(event_id);
CREATE INDEX IF NOT EXISTS idx_attendance_freelancer ON public.attendance_records(freelancer_id);

-- 18. event_completion_records
CREATE TABLE IF NOT EXISTS public.event_completion_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL UNIQUE REFERENCES public.events(id) ON DELETE CASCADE,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  total_assigned integer NOT NULL DEFAULT 0,
  total_verified_present integer NOT NULL DEFAULT 0,
  total_no_shows integer NOT NULL DEFAULT 0,
  completion_notes text,
  verified_by uuid NOT NULL REFERENCES public.profiles(id),
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Prevent overlapping confirmed/accepted worker assignments on the same event date & time
CREATE OR REPLACE FUNCTION public.prevent_worker_booking_overlap()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  new_date date;
  new_start time;
  new_end time;
BEGIN
  IF NEW.status NOT IN ('accepted', 'checked_in', 'checked_out', 'completed') THEN
    RETURN NEW;
  END IF;

  SELECT e.event_date, e.start_time, e.end_time
  INTO new_date, new_start, new_end
  FROM public.bookings b
  JOIN public.events e ON e.id = b.event_id
  WHERE b.id = NEW.booking_id;

  IF EXISTS (
    SELECT 1
    FROM public.booking_workers bw
    JOIN public.bookings b ON b.id = bw.booking_id
    JOIN public.events e ON e.id = b.event_id
    WHERE bw.freelancer_id = NEW.freelancer_id
      AND bw.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
      AND bw.status IN ('accepted', 'checked_in', 'checked_out', 'completed')
      AND e.event_date = new_date
      AND e.start_time < new_end
      AND new_start < e.end_time
  ) THEN
    RAISE EXCEPTION 'Worker already has an overlapping confirmed booking on % between % and %', new_date, new_start, new_end;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_worker_overlap
  BEFORE INSERT OR UPDATE ON public.booking_workers
  FOR EACH ROW EXECUTE FUNCTION public.prevent_worker_booking_overlap();

-- Triggers for updated_at
CREATE TRIGGER trg_events_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_event_req_updated_at BEFORE UPDATE ON public.event_requirements FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_job_apps_updated_at BEFORE UPDATE ON public.job_applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_booking_workers_updated_at BEFORE UPDATE ON public.booking_workers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_worker_avail_updated_at BEFORE UPDATE ON public.worker_availability FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_attendance_updated_at BEFORE UPDATE ON public.attendance_records FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ============================================================================
-- CREWX Platform â€” Migration 0003: Financial Management & Commission Engine
-- ============================================================================

DO $$ BEGIN
  CREATE TYPE public.commission_rule_category AS ENUM (
    'default',
    'bulk_recruitment',
    'regular_promoter',
    'hospitality_staffing',
    'technical_staffing',
    'urgent_recruitment',
    'complex_assisted',
    'enterprise_client',
    'event_override'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.approval_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM (
    'pending',
    'partial_paid',
    'paid',
    'failed',
    'refund_pending',
    'refunded',
    'disputed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payout_status AS ENUM (
    'pending_verification',
    'approved',
    'processing',
    'paid',
    'failed',
    'on_hold',
    'disputed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.ledger_entry_type AS ENUM (
    'client_funds_received',
    'worker_payout_liability',
    'crewx_platform_revenue',
    'tax_liability',
    'gateway_charge',
    'refund',
    'adjustment'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 19. commission_settings (global default & tax/advance defaults; strictly 10%-40%)
CREATE TABLE IF NOT EXISTS public.commission_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  default_commission_percent numeric(5,2) NOT NULL CHECK (default_commission_percent >= 10.00 AND default_commission_percent <= 40.00),
  min_allowed_percent numeric(5,2) NOT NULL DEFAULT 10.00 CHECK (min_allowed_percent = 10.00),
  max_allowed_percent numeric(5,2) NOT NULL DEFAULT 40.00 CHECK (max_allowed_percent = 40.00),
  default_tax_percent numeric(5,2) NOT NULL DEFAULT 18.00 CHECK (default_tax_percent >= 0 AND default_tax_percent <= 50.00),
  default_advance_percent numeric(5,2) NOT NULL DEFAULT 50.00 CHECK (default_advance_percent >= 0 AND default_advance_percent <= 100.00),
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  reason text NOT NULL,
  approval_status public.approval_status NOT NULL DEFAULT 'approved',
  is_active boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES public.profiles(id),
  approved_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 20. commission_rules (granular configurable rules, strictly 10%-40%)
CREATE TABLE IF NOT EXISTS public.commission_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category public.commission_rule_category NOT NULL,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE,
  client_id uuid REFERENCES public.client_profiles(id) ON DELETE CASCADE,
  commission_percent numeric(5,2) NOT NULL CHECK (commission_percent >= 10.00 AND commission_percent <= 40.00),
  min_allowed_percent numeric(5,2) NOT NULL DEFAULT 10.00 CHECK (min_allowed_percent = 10.00),
  max_allowed_percent numeric(5,2) NOT NULL DEFAULT 40.00 CHECK (max_allowed_percent = 40.00),
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  effective_until date,
  reason text NOT NULL,
  approval_status public.approval_status NOT NULL DEFAULT 'approved',
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id),
  approved_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_commission_rules_category ON public.commission_rules(category, is_active);
CREATE INDEX IF NOT EXISTS idx_commission_rules_event ON public.commission_rules(event_id);

-- 21. quotations
CREATE TABLE IF NOT EXISTS public.quotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.client_profiles(id) ON DELETE CASCADE,
  quotation_number text NOT NULL UNIQUE,
  worker_payout_total numeric(12,2) NOT NULL CHECK (worker_payout_total >= 0),
  platform_fee_amount numeric(12,2) NOT NULL CHECK (platform_fee_amount >= 0),
  tax_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  other_charges_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (other_charges_amount >= 0),
  total_amount numeric(12,2) NOT NULL CHECK (total_amount >= 0),
  advance_amount numeric(12,2) NOT NULL DEFAULT 0,
  remaining_balance numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'approved', 'rejected', 'expired')),
  approved_at timestamptz,
  expires_at timestamptz,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Link bookings.quotation_id FK now that quotations exists
ALTER TABLE public.bookings
  ADD CONSTRAINT fk_bookings_quotation
  FOREIGN KEY (quotation_id) REFERENCES public.quotations(id);

-- 22. quotation_items
CREATE TABLE IF NOT EXISTS public.quotation_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id uuid NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  requirement_id uuid NOT NULL REFERENCES public.event_requirements(id) ON DELETE CASCADE,
  job_role text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  worker_payout_per_person numeric(12,2) NOT NULL CHECK (worker_payout_per_person > 0),
  worker_payout_line_total numeric(12,2) NOT NULL CHECK (worker_payout_line_total > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 23. commission_snapshots (immutable once locked)
CREATE TABLE IF NOT EXISTS public.commission_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id uuid REFERENCES public.quotations(id) ON DELETE RESTRICT,
  booking_id uuid UNIQUE REFERENCES public.bookings(id) ON DELETE RESTRICT,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE RESTRICT,
  commission_rule_id uuid REFERENCES public.commission_rules(id),
  commission_percent numeric(5,2) NOT NULL CHECK (commission_percent >= 10.00 AND commission_percent <= 40.00),
  worker_payout_total numeric(12,2) NOT NULL CHECK (worker_payout_total >= 0),
  crewx_commission_amount numeric(12,2) NOT NULL CHECK (crewx_commission_amount >= 0),
  client_subtotal numeric(12,2) NOT NULL CHECK (client_subtotal >= 0),
  tax_percent numeric(5,2) NOT NULL DEFAULT 18.00,
  tax_amount numeric(12,2) NOT NULL DEFAULT 0,
  gateway_fee_amount numeric(12,2) NOT NULL DEFAULT 0,
  client_grand_total numeric(12,2) NOT NULL CHECK (client_grand_total >= 0),
  calculation_basis text NOT NULL,
  is_locked boolean NOT NULL DEFAULT true,
  locked_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

-- Enforce immutability of locked commission snapshots at database level
CREATE OR REPLACE FUNCTION public.enforce_commission_snapshot_immutability()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.is_locked = true THEN
    -- Allow only linking booking_id once if it was NULL at quotation time, nothing else
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'Locked commission snapshots cannot be deleted.';
    END IF;
    IF NEW.commission_percent <> OLD.commission_percent
       OR NEW.worker_payout_total <> OLD.worker_payout_total
       OR NEW.crewx_commission_amount <> OLD.crewx_commission_amount
       OR NEW.client_grand_total <> OLD.client_grand_total
       OR NEW.is_locked <> OLD.is_locked THEN
      RAISE EXCEPTION 'Locked commission snapshot % is immutable and cannot be modified.', OLD.id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_immutable_commission_snapshot
  BEFORE UPDATE OR DELETE ON public.commission_snapshots
  FOR EACH ROW EXECUTE FUNCTION public.enforce_commission_snapshot_immutability();

-- 24. payments
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid REFERENCES public.bookings(id) ON DELETE RESTRICT,
  quotation_id uuid REFERENCES public.quotations(id) ON DELETE RESTRICT,
  client_id uuid NOT NULL REFERENCES public.client_profiles(id) ON DELETE RESTRICT,
  payment_type text NOT NULL CHECK (payment_type IN ('advance', 'balance', 'full', 'subscription')),
  amount_due numeric(12,2) NOT NULL CHECK (amount_due >= 0),
  amount_paid numeric(12,2) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  status public.payment_status NOT NULL DEFAULT 'pending',
  due_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 25. payment_transactions (unique transaction reference + idempotency key)
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  provider_name text NOT NULL DEFAULT 'sandbox_test',
  provider_order_id text,
  provider_payment_id text,
  transaction_reference text NOT NULL UNIQUE,
  idempotency_key text NOT NULL UNIQUE,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL CHECK (status IN ('initiated', 'authorized', 'captured', 'failed', 'refunded')),
  raw_provider_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 26. worker_payouts (100% independent of CREWX commission)
CREATE TABLE IF NOT EXISTS public.worker_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_worker_id uuid NOT NULL UNIQUE REFERENCES public.booking_workers(id) ON DELETE RESTRICT,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE RESTRICT,
  freelancer_id uuid NOT NULL REFERENCES public.freelancer_profiles(id) ON DELETE RESTRICT,
  gross_amount numeric(12,2) NOT NULL CHECK (gross_amount > 0),
  deductions_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (deductions_amount = 0), -- Zero hidden deductions
  net_payout_amount numeric(12,2) NOT NULL CHECK (net_payout_amount = gross_amount),
  status public.payout_status NOT NULL DEFAULT 'pending_verification',
  provider_name text,
  provider_payout_id text,
  transaction_reference text UNIQUE,
  idempotency_key text NOT NULL UNIQUE,
  failure_reason text,
  rejection_reason text,
  verified_by uuid REFERENCES public.profiles(id),
  approved_by uuid REFERENCES public.profiles(id),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_worker_payouts_freelancer ON public.worker_payouts(freelancer_id);
CREATE INDEX IF NOT EXISTS idx_worker_payouts_status ON public.worker_payouts(status);

-- 27. financial_ledger (strictly separates client funds, worker liabilities, CREWX revenue, taxes, gateway fees)
CREATE TABLE IF NOT EXISTS public.financial_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id text NOT NULL UNIQUE,
  entry_type public.ledger_entry_type NOT NULL,
  direction text NOT NULL CHECK (direction IN ('credit', 'debit')),
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'INR',
  event_id uuid REFERENCES public.events(id),
  booking_id uuid REFERENCES public.bookings(id),
  payment_id uuid REFERENCES public.payments(id),
  worker_payout_id uuid REFERENCES public.worker_payouts(id),
  description text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ledger_entry_type ON public.financial_ledger(entry_type);
CREATE INDEX IF NOT EXISTS idx_ledger_booking ON public.financial_ledger(booking_id);

-- 28. refunds
CREATE TABLE IF NOT EXISTS public.refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  booking_id uuid REFERENCES public.bookings(id),
  client_id uuid NOT NULL REFERENCES public.client_profiles(id),
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'processing', 'refunded', 'rejected', 'failed')),
  provider_refund_id text,
  idempotency_key text NOT NULL UNIQUE,
  approved_by uuid REFERENCES public.profiles(id),
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 29. invoices
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE,
  client_id uuid NOT NULL REFERENCES public.client_profiles(id),
  booking_id uuid REFERENCES public.bookings(id),
  quotation_id uuid REFERENCES public.quotations(id),
  subtotal_amount numeric(12,2) NOT NULL,
  tax_amount numeric(12,2) NOT NULL DEFAULT 0,
  total_amount numeric(12,2) NOT NULL,
  status text NOT NULL DEFAULT 'issued' CHECK (status IN ('draft', 'issued', 'paid', 'partially_paid', 'void')),
  pdf_storage_path text,
  issued_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_commission_settings_updated_at BEFORE UPDATE ON public.commission_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_commission_rules_updated_at BEFORE UPDATE ON public.commission_rules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_quotations_updated_at BEFORE UPDATE ON public.quotations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_worker_payouts_updated_at BEFORE UPDATE ON public.worker_payouts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ============================================================================
-- CREWX Platform â€” Migration 0004: Subscriptions, Ads, Support, Audit & Settings
-- ============================================================================

-- 30. subscription_plans (client-optional subscriptions; freelancers NEVER pay subscription in MVP)
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  price_monthly_inr numeric(12,2) NOT NULL DEFAULT 0 CHECK (price_monthly_inr >= 0),
  is_custom_pricing boolean NOT NULL DEFAULT false,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.subscription_plans (slug, name, price_monthly_inr, is_custom_pricing, features) VALUES
  ('starter', 'Starter', 0, false, '["Post unlimited events", "Direct & CREWX-assisted recruitment", "Transparent quotations", "Standard email support"]'::jsonb),
  ('business', 'Business', 999, false, '["Priority Operations sourcing", "Dedicated shortlist turnaround", "Company verified badge", "GST-ready monthly invoice summary"]'::jsonb),
  ('professional', 'Professional', 2499, false, '["Dedicated account coordinator", "Multi-city Chennai & Bengaluru staffing", "On-site attendance replacement SLA", "Priority support desk"]'::jsonb),
  ('enterprise', 'Enterprise', 0, true, '["Custom negotiated enterprise commission rules", "Custom payment & credit terms", "Dedicated onsite operations lead", "API & bulk roster integration"]'::jsonb)
ON CONFLICT (slug) DO NOTHING;

-- 31. subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.client_profiles(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.subscription_plans(id),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'cancelled', 'expired')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  amount_paid_inr numeric(12,2) NOT NULL DEFAULT 0,
  assigned_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 32. advertisements
CREATE TABLE IF NOT EXISTS public.advertisements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  banner_url text NOT NULL,
  target_url text,
  placement text NOT NULL CHECK (placement IN ('client_home', 'manpower_home', 'job_listing', 'event_discovery', 'web_banner')),
  target_audience text NOT NULL DEFAULT 'all' CHECK (target_audience IN ('client', 'freelancer', 'all')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  impressions_count integer NOT NULL DEFAULT 0,
  clicks_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 33. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  type text NOT NULL,
  reference_type text,
  reference_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

-- 34. reviews
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewer_role text NOT NULL CHECK (reviewer_role IN ('client', 'freelancer')),
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (booking_id, reviewer_id, reviewee_id)
);

-- 35. support_tickets
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text NOT NULL UNIQUE,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  assigned_to uuid REFERENCES public.profiles(id),
  category text NOT NULL CHECK (category IN (
    'client_complaint',
    'worker_complaint',
    'payment_issue',
    'booking_dispute',
    'event_incident',
    'verification_escalation',
    'general'
  )),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'escalated', 'resolved', 'closed')),
  subject text NOT NULL,
  description text NOT NULL,
  event_id uuid REFERENCES public.events(id),
  booking_id uuid REFERENCES public.bookings(id),
  escalated_to_admin boolean NOT NULL DEFAULT false,
  resolution_notes text,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 36. support_messages
CREATE TABLE IF NOT EXISTS public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id),
  message text NOT NULL,
  is_internal_note boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 37. audit_logs (immutable security & commission change history)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES public.profiles(id),
  actor_role text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  previous_data jsonb,
  new_data jsonb,
  reason text,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- 38. system_settings
CREATE TABLE IF NOT EXISTS public.system_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  description text,
  updated_by uuid REFERENCES public.profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.system_settings (key, value, description) VALUES
  ('pilot_cities', '["Chennai", "Bengaluru"]'::jsonb, 'Active pilot cities for CREWX deployment'),
  ('payment_provider', '{"mode": "sandbox_test", "live_enabled": false}'::jsonb, 'Configured payment adapter mode'),
  ('cancellation_policy', '{"free_cancel_hours": 48, "late_cancel_fee_percent": 25}'::jsonb, 'Client cancellation policy')
ON CONFLICT (key) DO NOTHING;

-- Automatic audit logging for commission_rules & commission_settings
CREATE OR REPLACE FUNCTION public.audit_commission_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_logs (
    actor_user_id,
    action,
    entity_type,
    entity_id,
    previous_data,
    new_data,
    reason
  ) VALUES (
    auth.uid(),
    TG_OP,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END,
    COALESCE(NEW.reason, OLD.reason)
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_audit_commission_rules
  AFTER INSERT OR UPDATE OR DELETE ON public.commission_rules
  FOR EACH ROW EXECUTE FUNCTION public.audit_commission_changes();

CREATE TRIGGER trg_audit_commission_settings
  AFTER INSERT OR UPDATE OR DELETE ON public.commission_settings
  FOR EACH ROW EXECUTE FUNCTION public.audit_commission_changes();

CREATE TRIGGER trg_sub_plans_updated_at BEFORE UPDATE ON public.subscription_plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_subs_updated_at BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_ads_updated_at BEFORE UPDATE ON public.advertisements FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_support_tickets_updated_at BEFORE UPDATE ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ============================================================================
-- CREWX Platform â€” Migration 0005: Row Level Security, Storage & Realtime
-- ============================================================================

-- Enable RLS on ALL 38 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancer_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_records ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.event_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shortlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_completion_records ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.commission_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertisements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Safe public directory view for Clients reviewing candidates (hides bank/ID/emergency PII)
-- ============================================================================
CREATE OR REPLACE VIEW public.freelancer_candidate_cards AS
SELECT
  fp.id,
  fp.user_id,
  p.full_name,
  p.avatar_url,
  fp.current_location,
  fp.preferred_locations,
  fp.languages,
  fp.education,
  fp.experience_years,
  fp.experience_summary,
  fp.skills,
  fp.verification_status,
  fp.rating_avg,
  fp.completed_assignments_count
FROM public.freelancer_profiles fp
JOIN public.profiles p ON p.id = fp.user_id
WHERE p.is_active = true AND p.is_suspended = false;

-- ============================================================================
-- 1. Auth & Profiles Policies
-- ============================================================================
CREATE POLICY "profiles_select_own_or_staff" ON public.profiles
  FOR SELECT USING (
    id = auth.uid() OR public.is_operations_staff() OR public.is_admin_or_finance()
  );

CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (
    id = auth.uid() OR public.auth_has_role(ARRAY['super_admin', 'admin']::public.user_role[])
  )
  WITH CHECK (
    id = auth.uid() OR public.auth_has_role(ARRAY['super_admin', 'admin']::public.user_role[])
  );

CREATE POLICY "user_roles_select" ON public.user_roles
  FOR SELECT USING (
    user_id = auth.uid() OR public.is_admin_or_finance() OR public.is_operations_staff()
  );

CREATE POLICY "user_roles_admin_manage" ON public.user_roles
  FOR ALL USING (public.auth_has_role(ARRAY['super_admin', 'admin']::public.user_role[]))
  WITH CHECK (public.auth_has_role(ARRAY['super_admin', 'admin']::public.user_role[]));

CREATE POLICY "role_permissions_read_authenticated" ON public.role_permissions
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "client_profiles_select" ON public.client_profiles
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_operations_staff()
    OR public.is_admin_or_finance()
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.client_id = client_profiles.id
        AND e.status IN ('confirmed', 'recruiting', 'in_progress')
    )
  );

CREATE POLICY "client_profiles_insert_own" ON public.client_profiles
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "client_profiles_update" ON public.client_profiles
  FOR UPDATE USING (
    user_id = auth.uid()
    OR public.auth_has_permission('clients.verify')
    OR public.auth_has_permission('clients.flag')
    OR public.is_admin_or_finance()
  );

-- Freelancers see ONLY their own full profile; Ops & Admin can review; Clients use freelancer_candidate_cards
CREATE POLICY "freelancer_profiles_select" ON public.freelancer_profiles
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_operations_staff()
    OR public.is_admin_or_finance()
  );

CREATE POLICY "freelancer_profiles_insert_own" ON public.freelancer_profiles
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "freelancer_profiles_update" ON public.freelancer_profiles
  FOR UPDATE USING (
    user_id = auth.uid()
    OR public.auth_has_permission('freelancers.verify')
    OR public.is_admin_or_finance()
  );

CREATE POLICY "company_documents_access" ON public.company_documents
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = company_documents.client_id AND cp.user_id = auth.uid())
    OR public.is_operations_staff()
    OR public.is_admin_or_finance()
  );

CREATE POLICY "freelancer_documents_access" ON public.freelancer_documents
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.freelancer_profiles fp WHERE fp.id = freelancer_documents.freelancer_id AND fp.user_id = auth.uid())
    OR public.is_operations_staff()
    OR public.is_admin_or_finance()
  );

CREATE POLICY "verification_records_access" ON public.verification_records
  FOR ALL USING (
    public.is_operations_staff()
    OR public.is_admin_or_finance()
    OR (subject_type = 'client' AND EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = verification_records.subject_id AND cp.user_id = auth.uid()))
    OR (subject_type = 'freelancer' AND EXISTS (SELECT 1 FROM public.freelancer_profiles fp WHERE fp.id = verification_records.subject_id AND fp.user_id = auth.uid()))
  );

-- ============================================================================
-- 2. Events, Recruitment, Bookings & Attendance Policies
-- ============================================================================
CREATE POLICY "event_categories_public_read" ON public.event_categories
  FOR SELECT USING (true);

CREATE POLICY "events_select" ON public.events
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = events.client_id AND cp.user_id = auth.uid())
    OR public.is_operations_staff()
    OR public.is_admin_or_finance()
    OR (status IN ('confirmed', 'recruiting', 'in_progress') AND auth.uid() IS NOT NULL)
  );

CREATE POLICY "events_insert_client" ON public.events
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = events.client_id AND cp.user_id = auth.uid())
    OR public.is_admin_or_finance()
  );

CREATE POLICY "events_update" ON public.events
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = events.client_id AND cp.user_id = auth.uid())
    OR public.auth_has_permission('events.write')
    OR public.auth_has_permission('events.approve')
    OR public.is_admin_or_finance()
  );

CREATE POLICY "event_requirements_select" ON public.event_requirements
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.events e
      LEFT JOIN public.client_profiles cp ON cp.id = e.client_id
      WHERE e.id = event_requirements.event_id
        AND (
          cp.user_id = auth.uid()
          OR public.is_operations_staff()
          OR public.is_admin_or_finance()
          OR (e.status IN ('confirmed', 'recruiting', 'in_progress') AND auth.uid() IS NOT NULL)
        )
    )
  );

CREATE POLICY "event_requirements_write_client_or_staff" ON public.event_requirements
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.events e
      JOIN public.client_profiles cp ON cp.id = e.client_id
      WHERE e.id = event_requirements.event_id AND cp.user_id = auth.uid()
    )
    OR public.auth_has_permission('events.write')
    OR public.is_admin_or_finance()
  );

CREATE POLICY "job_applications_select" ON public.job_applications
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.freelancer_profiles fp WHERE fp.id = job_applications.freelancer_id AND fp.user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.events e
      JOIN public.client_profiles cp ON cp.id = e.client_id
      WHERE e.id = job_applications.event_id AND cp.user_id = auth.uid()
    )
    OR public.is_operations_staff()
    OR public.is_admin_or_finance()
  );

CREATE POLICY "job_applications_insert_freelancer" ON public.job_applications
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.freelancer_profiles fp WHERE fp.id = job_applications.freelancer_id AND fp.user_id = auth.uid())
  );

CREATE POLICY "job_applications_update" ON public.job_applications
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.freelancer_profiles fp WHERE fp.id = job_applications.freelancer_id AND fp.user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.events e
      JOIN public.client_profiles cp ON cp.id = e.client_id
      WHERE e.id = job_applications.event_id AND cp.user_id = auth.uid()
    )
    OR public.auth_has_permission('recruitment.manage')
    OR public.is_admin_or_finance()
  );

CREATE POLICY "shortlists_access" ON public.shortlists
  FOR ALL USING (
    public.auth_has_permission('recruitment.manage')
    OR public.is_admin_or_finance()
    OR EXISTS (
      SELECT 1 FROM public.events e
      JOIN public.client_profiles cp ON cp.id = e.client_id
      WHERE e.id = shortlists.event_id AND cp.user_id = auth.uid()
    )
  );

CREATE POLICY "bookings_select" ON public.bookings
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = bookings.client_id AND cp.user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.booking_workers bw
      JOIN public.freelancer_profiles fp ON fp.id = bw.freelancer_id
      WHERE bw.booking_id = bookings.id AND fp.user_id = auth.uid()
    )
    OR public.is_operations_staff()
    OR public.is_admin_or_finance()
  );

CREATE POLICY "bookings_write_staff" ON public.bookings
  FOR ALL USING (
    public.auth_has_permission('recruitment.manage')
    OR public.is_admin_or_finance()
  );

CREATE POLICY "booking_workers_select" ON public.booking_workers
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.freelancer_profiles fp WHERE fp.id = booking_workers.freelancer_id AND fp.user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.client_profiles cp ON cp.id = b.client_id
      WHERE b.id = booking_workers.booking_id AND cp.user_id = auth.uid()
    )
    OR public.is_operations_staff()
    OR public.is_admin_or_finance()
  );

CREATE POLICY "booking_workers_update_worker_or_staff" ON public.booking_workers
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.freelancer_profiles fp WHERE fp.id = booking_workers.freelancer_id AND fp.user_id = auth.uid())
    OR public.auth_has_permission('recruitment.manage')
    OR public.auth_has_permission('attendance.verify')
    OR public.is_admin_or_finance()
  );

CREATE POLICY "worker_availability_own_or_staff" ON public.worker_availability
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.freelancer_profiles fp WHERE fp.id = worker_availability.freelancer_id AND fp.user_id = auth.uid())
    OR public.is_operations_staff()
    OR public.is_admin_or_finance()
  );

CREATE POLICY "attendance_records_select" ON public.attendance_records
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.freelancer_profiles fp WHERE fp.id = attendance_records.freelancer_id AND fp.user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.events e
      JOIN public.client_profiles cp ON cp.id = e.client_id
      WHERE e.id = attendance_records.event_id AND cp.user_id = auth.uid()
    )
    OR public.is_operations_staff()
    OR public.is_admin_or_finance()
  );

CREATE POLICY "attendance_records_write" ON public.attendance_records
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.freelancer_profiles fp WHERE fp.id = attendance_records.freelancer_id AND fp.user_id = auth.uid())
    OR public.auth_has_permission('attendance.verify')
    OR public.is_admin_or_finance()
  );

CREATE POLICY "event_completion_records_access" ON public.event_completion_records
  FOR ALL USING (
    public.auth_has_permission('attendance.verify')
    OR public.is_admin_or_finance()
    OR EXISTS (
      SELECT 1 FROM public.events e
      JOIN public.client_profiles cp ON cp.id = e.client_id
      WHERE e.id = event_completion_records.event_id AND cp.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 3. Financial Management Policies (STRICT Admin/Finance isolation!)
-- ============================================================================
CREATE POLICY "commission_settings_admin_finance_only" ON public.commission_settings
  FOR ALL USING (public.auth_has_permission('commission.read'))
  WITH CHECK (public.auth_has_permission('commission.write'));

CREATE POLICY "commission_rules_admin_finance_only" ON public.commission_rules
  FOR ALL USING (public.auth_has_permission('commission.read'))
  WITH CHECK (public.auth_has_permission('commission.write'));

CREATE POLICY "commission_snapshots_admin_finance_only" ON public.commission_snapshots
  FOR SELECT USING (public.auth_has_permission('commission.read'));

CREATE POLICY "quotations_client_own_or_admin" ON public.quotations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = quotations.client_id AND cp.user_id = auth.uid())
    OR public.is_admin_or_finance()
  );

CREATE POLICY "quotations_client_approve" ON public.quotations
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = quotations.client_id AND cp.user_id = auth.uid())
    OR public.is_admin_or_finance()
  );

CREATE POLICY "quotation_items_select" ON public.quotation_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.quotations q
      JOIN public.client_profiles cp ON cp.id = q.client_id
      WHERE q.id = quotation_items.quotation_id AND (cp.user_id = auth.uid() OR public.is_admin_or_finance())
    )
  );

CREATE POLICY "payments_client_or_finance" ON public.payments
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = payments.client_id AND cp.user_id = auth.uid())
    OR public.auth_has_permission('financials.read')
  );

CREATE POLICY "payment_transactions_finance_or_owner" ON public.payment_transactions
  FOR SELECT USING (
    public.auth_has_permission('financials.read')
    OR EXISTS (
      SELECT 1 FROM public.payments p
      JOIN public.client_profiles cp ON cp.id = p.client_id
      WHERE p.id = payment_transactions.payment_id AND cp.user_id = auth.uid()
    )
  );

CREATE POLICY "worker_payouts_own_or_finance" ON public.worker_payouts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.freelancer_profiles fp WHERE fp.id = worker_payouts.freelancer_id AND fp.user_id = auth.uid())
    OR public.auth_has_permission('payouts.read')
  );

CREATE POLICY "worker_payouts_finance_manage" ON public.worker_payouts
  FOR UPDATE USING (public.auth_has_permission('payouts.approve') OR public.auth_has_permission('payouts.process'))
  WITH CHECK (public.auth_has_permission('payouts.approve') OR public.auth_has_permission('payouts.process'));

CREATE POLICY "financial_ledger_finance_only" ON public.financial_ledger
  FOR SELECT USING (public.auth_has_permission('financials.read'));

CREATE POLICY "refunds_client_or_finance" ON public.refunds
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = refunds.client_id AND cp.user_id = auth.uid())
    OR public.auth_has_permission('financials.read')
  );

CREATE POLICY "invoices_client_or_finance" ON public.invoices
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = invoices.client_id AND cp.user_id = auth.uid())
    OR public.auth_has_permission('financials.read')
  );

-- ============================================================================
-- 4. Platform Management Policies
-- ============================================================================
CREATE POLICY "subscription_plans_read_all" ON public.subscription_plans
  FOR SELECT USING (true);

CREATE POLICY "subscription_plans_admin_write" ON public.subscription_plans
  FOR ALL USING (public.auth_has_permission('subscriptions.manage'));

CREATE POLICY "subscriptions_client_or_admin" ON public.subscriptions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.client_profiles cp WHERE cp.id = subscriptions.client_id AND cp.user_id = auth.uid())
    OR public.auth_has_permission('subscriptions.manage')
  );

CREATE POLICY "advertisements_read_active" ON public.advertisements
  FOR SELECT USING (is_active = true OR public.auth_has_permission('ads.manage'));

CREATE POLICY "advertisements_admin_write" ON public.advertisements
  FOR ALL USING (public.auth_has_permission('ads.manage'));

CREATE POLICY "notifications_own" ON public.notifications
  FOR ALL USING (user_id = auth.uid() OR public.is_admin_or_finance());

CREATE POLICY "reviews_read_all_auth" ON public.reviews
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "reviews_insert_participant" ON public.reviews
  FOR INSERT WITH CHECK (reviewer_id = auth.uid());

CREATE POLICY "support_tickets_access" ON public.support_tickets
  FOR ALL USING (
    created_by = auth.uid()
    OR public.auth_has_permission('support.manage')
    OR public.is_admin_or_finance()
  );

CREATE POLICY "support_messages_access" ON public.support_messages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = support_messages.ticket_id
        AND (
          (st.created_by = auth.uid() AND support_messages.is_internal_note = false)
          OR public.auth_has_permission('support.manage')
          OR public.is_admin_or_finance()
        )
    )
  );

CREATE POLICY "audit_logs_admin_only" ON public.audit_logs
  FOR SELECT USING (public.auth_has_permission('audit.read'));

CREATE POLICY "system_settings_read_staff" ON public.system_settings
  FOR SELECT USING (public.is_admin_or_finance() OR public.is_operations_staff());

CREATE POLICY "system_settings_super_admin_write" ON public.system_settings
  FOR ALL USING (public.auth_has_permission('settings.manage'));

-- ============================================================================
-- 5. Storage Buckets & Policies
-- ============================================================================
INSERT INTO storage.buckets (id, name, public) VALUES
  ('company-documents', 'company-documents', false),
  ('freelancer-documents', 'freelancer-documents', false),
  ('invoices', 'invoices', false),
  ('event-posters', 'event-posters', true),
  ('ad-banners', 'ad-banners', true),
  ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Private document access: only uploader (folder prefix = auth.uid()) or ops/admin staff
CREATE POLICY "private_docs_owner_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('company-documents', 'freelancer-documents')
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "private_docs_owner_or_staff_select" ON storage.objects
  FOR SELECT USING (
    bucket_id IN ('company-documents', 'freelancer-documents', 'invoices')
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR public.is_operations_staff()
      OR public.is_admin_or_finance()
    )
  );

-- Public visual assets (posters, banners, avatars)
CREATE POLICY "public_assets_read" ON storage.objects
  FOR SELECT USING (bucket_id IN ('event-posters', 'ad-banners', 'avatars'));

CREATE POLICY "public_assets_auth_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('event-posters', 'ad-banners', 'avatars')
    AND auth.uid() IS NOT NULL
  );

-- ============================================================================
-- 6. Supabase Realtime Publication
-- ============================================================================
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.job_applications;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_records;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.support_messages;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- CREWX Platform â€” Comprehensive Pilot Seed Data (Chennai & Bengaluru)
-- Test Password for all seeded accounts: CrewX@Pilot2026!
-- ============================================================================

DO $$
DECLARE
  v_pw text := crypt('CrewX@Pilot2026!', gen_salt('bf'));

  -- Fixed UUIDs for deterministic references
  u_super_admin uuid := '10000000-0000-0000-0000-000000000001';
  u_finance_admin uuid := '10000000-0000-0000-0000-000000000002';
  u_ops_manager uuid := '10000000-0000-0000-0000-000000000003';
  u_ops_exec uuid := '10000000-0000-0000-0000-000000000004';

  u_client_1 uuid := '20000000-0000-0000-0000-000000000001';
  u_client_2 uuid := '20000000-0000-0000-0000-000000000002';
  u_client_3 uuid := '20000000-0000-0000-0000-000000000003';

  cp_1 uuid := '21000000-0000-0000-0000-000000000001';
  cp_2 uuid := '21000000-0000-0000-0000-000000000002';
  cp_3 uuid := '21000000-0000-0000-0000-000000000003';

  cat_corp uuid;
  cat_music uuid;
  cat_cricket uuid;
  cat_launch uuid;
  cat_expo uuid;

  evt_1 uuid := '40000000-0000-0000-0000-000000000001';
  evt_2 uuid := '40000000-0000-0000-0000-000000000002';
  evt_3 uuid := '40000000-0000-0000-0000-000000000003';
  evt_4 uuid := '40000000-0000-0000-0000-000000000004';

  req_1 uuid := '41000000-0000-0000-0000-000000000001';
  req_2 uuid := '41000000-0000-0000-0000-000000000002';
  req_3 uuid := '41000000-0000-0000-0000-000000000003';
  req_4 uuid := '41000000-0000-0000-0000-000000000004';
  req_5 uuid := '41000000-0000-0000-0000-000000000005';
  req_6 uuid := '41000000-0000-0000-0000-000000000006';

  q_1 uuid := '50000000-0000-0000-0000-000000000001';
  q_2 uuid := '50000000-0000-0000-0000-000000000002';
  q_3 uuid := '50000000-0000-0000-0000-000000000003';

  b_1 uuid := '51000000-0000-0000-0000-000000000001';
  b_2 uuid := '51000000-0000-0000-0000-000000000002';

  pay_1 uuid := '52000000-0000-0000-0000-000000000001';
  pay_2 uuid := '52000000-0000-0000-0000-000000000002';

  bw_1 uuid := '53000000-0000-0000-0000-000000000001';
  bw_2 uuid := '53000000-0000-0000-0000-000000000002';
  bw_3 uuid := '53000000-0000-0000-0000-000000000003';

  rule_def uuid := '60000000-0000-0000-0000-000000000001';
  rule_bulk uuid := '60000000-0000-0000-0000-000000000002';
  rule_hosp uuid := '60000000-0000-0000-0000-000000000003';
  rule_tech uuid := '60000000-0000-0000-0000-000000000004';
  rule_urg uuid := '60000000-0000-0000-0000-000000000005';
  rule_comp uuid := '60000000-0000-0000-0000-000000000006';

  i integer;
  v_fl_user uuid;
  v_fl_prof uuid;
  v_names text[] := ARRAY[
    'Arjun Karthik', 'Divya Lakshmi', 'Praveen Raj', 'Sneha Krishnan', 'Vignesh Babu',
    'Keerthana Devi', 'Surya Narayanan', 'Ananya Sundar', 'Harish Kumar', 'Meenakshi Iyer',
    'Rohan Menon', 'Pooja Nair', 'Karthikeyan S', 'Nandini Rao', 'Sanjay Venkat',
    'Aishwarya Balaji', 'Deepak Sharma', 'Swathi Murugan', 'Naveen Prasad', 'Shruti Hegde'
  ];
  v_skills_pool text[][] := ARRAY[
    ARRAY['Promoter', 'Brand Activation', 'Crowd Management'],
    ARRAY['Hospitality', 'VIP Registration', 'Guest Relations'],
    ARRAY['Stage Technical', 'Audio Visual', 'Lighting'],
    ARRAY['Registration Desk', 'Check-in Scanning', 'Hospitality'],
    ARRAY['Event Volunteer', 'Logistics', 'Crowd Management']
  ];
BEGIN
  -- 1. Seed Staff, Admin, Ops, and Client auth users
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (u_super_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'jagan.admin@crewx.in', crypt('jagan@5001', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Jagan Admin"}', now(), now()),
    (u_finance_admin, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'finance@crewx.in', v_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Lakshmi Narayanan"}', now(), now()),
    (u_ops_manager, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'jagan@crewx.in', crypt('jagan@5001', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Jagan"}', now(), now()),
    (u_ops_exec, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ops.exec@crewx.in', v_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Priya Dharshini"}', now(), now()),
    (u_client_1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'events@coromandeltech.in', v_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ramesh Subramanian","app_role":"client"}', now(), now()),
    (u_client_2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'brand@madraslive.in', v_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Kavitha Madhavan","app_role":"client"}', now(), now()),
    (u_client_3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ops@bengaluruexpo.in', v_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Siddharth Hegde","app_role":"client"}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  -- Profiles & Roles
  UPDATE public.profiles SET phone = '+919840000001', city = 'Chennai', terms_accepted_at = now() WHERE id = u_super_admin;
  UPDATE public.profiles SET phone = '+919840000002', city = 'Chennai', terms_accepted_at = now() WHERE id = u_finance_admin;
  UPDATE public.profiles SET phone = '+919840000003', city = 'Chennai', terms_accepted_at = now() WHERE id = u_ops_manager;
  UPDATE public.profiles SET phone = '+919840000004', city = 'Chennai', terms_accepted_at = now() WHERE id = u_ops_exec;
  UPDATE public.profiles SET phone = '+919840100001', city = 'Chennai', terms_accepted_at = now() WHERE id = u_client_1;
  UPDATE public.profiles SET phone = '+919840100002', city = 'Chennai', terms_accepted_at = now() WHERE id = u_client_2;
  UPDATE public.profiles SET phone = '+919845100003', city = 'Bengaluru', terms_accepted_at = now() WHERE id = u_client_3;

  INSERT INTO public.user_roles (user_id, role) VALUES
    (u_super_admin, 'super_admin'),
    (u_finance_admin, 'finance_admin'),
    (u_ops_manager, 'operations_manager'),
    (u_ops_exec, 'operations_executive'),
    (u_client_1, 'client'),
    (u_client_2, 'client'),
    (u_client_3, 'client')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- Client Profiles
  INSERT INTO public.client_profiles (id, user_id, company_name, company_type, gstin, billing_address, city, state, contact_person, contact_phone, contact_email, verification_status, subscription_tier, rating_avg)
  VALUES
    (cp_1, u_client_1, 'Coromandel Tech Solutions Pvt Ltd', 'Corporate', '33AAACC1234D1Z5', 'TIDEL Park, Taramani, Chennai 600113', 'Chennai', 'Tamil Nadu', 'Ramesh Subramanian', '+919840100001', 'events@coromandeltech.in', 'verified', 'professional', 4.80),
    (cp_2, u_client_2, 'Madras Live Entertainment', 'Event Agency', '33AAACM5678E1Z2', 'Nungambakkam High Rd, Chennai 600034', 'Chennai', 'Tamil Nadu', 'Kavitha Madhavan', '+919840100002', 'brand@madraslive.in', 'verified', 'business', 4.65),
    (cp_3, u_client_3, 'Bengaluru Expo Collective', 'Exhibitions', '29AAACB9999F1Z1', 'Indiranagar 100ft Rd, Bengaluru 560038', 'Bengaluru', 'Karnataka', 'Siddharth Hegde', '+919845100003', 'ops@bengaluruexpo.in', 'pending', 'starter', 4.50)
  ON CONFLICT (id) DO NOTHING;

  -- 2. Seed 20 Freelancers
  FOR i IN 1..20 LOOP
    v_fl_user := ('30000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;
    v_fl_prof := ('31000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;

    INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    VALUES (
      v_fl_user,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'crew' || i || '@crewx.in',
      v_pw,
      now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('full_name', v_names[i], 'app_role', 'freelancer'),
      now(),
      now()
    )
    ON CONFLICT (id) DO NOTHING;

    UPDATE public.profiles
    SET phone = '+9199402' || lpad(i::text, 5, '0'),
        city = CASE WHEN i <= 15 THEN 'Chennai' ELSE 'Bengaluru' END,
        terms_accepted_at = now()
    WHERE id = v_fl_user;

    INSERT INTO public.user_roles (user_id, role) VALUES (v_fl_user, 'freelancer') ON CONFLICT DO NOTHING;

    INSERT INTO public.freelancer_profiles (
      id, user_id, date_of_birth, current_location, preferred_locations, languages,
      education, experience_years, experience_summary, skills,
      emergency_contact_name, emergency_contact_phone,
      payout_account_holder, payout_bank_name, payout_account_last4, payout_ifsc, payout_upi_id,
      verification_status, onboarding_stage, profile_completion_percent, rating_avg, completed_assignments_count
    ) VALUES (
      v_fl_prof,
      v_fl_user,
      '1999-05-14'::date + (i * 45),
      CASE WHEN i <= 15 THEN 'Chennai' ELSE 'Bengaluru' END,
      CASE WHEN i <= 15 THEN ARRAY['Chennai', 'Bengaluru'] ELSE ARRAY['Bengaluru', 'Chennai'] END,
      CASE WHEN i <= 15 THEN ARRAY['Tamil', 'English'] ELSE ARRAY['Kannada', 'English', 'Hindi'] END,
      'B.Com / Event Management',
      (i % 5) + 1,
      'Experienced event professional across Chennai & Bengaluru corporate, sports, and live entertainment shows.',
      v_skills_pool[((i - 1) % 5) + 1],
      'Family Guardian ' || i,
      '+9198409' || lpad(i::text, 5, '0'),
      v_names[i],
      'HDFC Bank',
      lpad((1000 + i)::text, 4, '0'),
      'HDFC0001234',
      'crew' || i || '@okhdfcbank',
      CASE WHEN i <= 16 THEN 'verified'::public.verification_status WHEN i <= 18 THEN 'under_review'::public.verification_status ELSE 'pending'::public.verification_status END,
      CASE WHEN i <= 16 THEN 'approved' ELSE 'doc_review' END,
      CASE WHEN i <= 16 THEN 100 ELSE 75 END,
      4.50 + ((i % 5) * 0.1),
      CASE WHEN i <= 16 THEN (i % 8) + 2 ELSE 0 END
    )
    ON CONFLICT (id) DO NOTHING;
  END LOOP;

  -- 3. Seed Commission Settings & Configurable Rules (10%-40%)
  INSERT INTO public.commission_settings (default_commission_percent, default_tax_percent, default_advance_percent, reason, approval_status, updated_by, approved_by)
  VALUES (20.00, 18.00, 50.00, 'Initial Chennai pilot default commission configuration', 'approved', u_super_admin, u_super_admin);

  INSERT INTO public.commission_rules (id, name, category, commission_percent, effective_from, reason, approval_status, created_by, approved_by) VALUES
    (rule_def, 'Standard Platform Default', 'default', 20.00, '2026-12-01', 'Standard marketplace rate', 'approved', u_super_admin, u_super_admin),
    (rule_bulk, 'Large Bulk Recruitment (25+ crew)', 'bulk_recruitment', 12.50, '2026-12-01', 'Volume discount tier within 10-15% band', 'approved', u_finance_admin, u_super_admin),
    (rule_hosp, 'Hospitality Staffing Standard', 'hospitality_staffing', 22.00, '2026-12-01', 'Curated hospitality vetting tier', 'approved', u_finance_admin, u_super_admin),
    (rule_tech, 'Technical Crew Staffing', 'technical_staffing', 25.00, '2026-12-01', 'Specialized AV/stage crew tier', 'approved', u_finance_admin, u_super_admin),
    (rule_urg, 'Urgent Turnaround (<48h)', 'urgent_recruitment', 30.00, '2026-12-01', 'Rapid mobilization SLA tier', 'approved', u_finance_admin, u_super_admin),
    (rule_comp, 'Complex CREWX-Assisted Deployment', 'complex_assisted', 35.00, '2026-12-01', 'Full end-to-end onsite supervision tier', 'approved', u_finance_admin, u_super_admin)
  ON CONFLICT (id) DO NOTHING;

  -- 4. Events & Multiple Manpower Requirements
  SELECT id INTO cat_corp FROM public.event_categories WHERE slug = 'corporate_events';
  SELECT id INTO cat_music FROM public.event_categories WHERE slug = 'music_events';
  SELECT id INTO cat_cricket FROM public.event_categories WHERE slug = 'cricket_events';
  SELECT id INTO cat_launch FROM public.event_categories WHERE slug = 'product_launches';
  SELECT id INTO cat_expo FROM public.event_categories WHERE slug = 'exhibitions';

  INSERT INTO public.events (id, client_id, category_id, title, description, city, venue_name, full_address, latitude, longitude, google_maps_url, event_date, start_time, end_time, recruitment_mode, status, is_urgent)
  VALUES
    (evt_1, cp_1, cat_corp, 'Coromandel Corporate Annual Day 2026', 'Full-day corporate conference and awards gala for 1,200 employees.', 'Chennai', 'Chennai Trade Centre', 'Mount Poonamallee High Rd, Nandambakkam, Chennai 600089', 13.0102, 80.1846, 'https://maps.google.com/?q=13.0102,80.1846', CURRENT_DATE + 7, '09:00', '19:00', 'crewx_assisted', 'recruiting', false),
    (evt_2, cp_2, cat_music, 'Marina Sunset Music Festival', 'Live indie & electronic concert along ECR shoreline.', 'Chennai', 'YMCA Grounds Royapettah', 'Royapettah High Rd, Chennai 600014', 13.0524, 80.2610, 'https://maps.google.com/?q=13.0524,80.2610', CURRENT_DATE + 12, '15:00', '23:00', 'direct_selection', 'confirmed', false),
    (evt_3, cp_2, cat_cricket, 'Chepauk T20 Fan Park Activation', 'Interactive brand booths and hospitality lounges for matchday fans.', 'Chennai', 'MA Chidambaram Stadium Precinct', 'Wallajah Rd, Chepauk, Chennai 600005', 13.0628, 80.2793, 'https://maps.google.com/?q=13.0628,80.2793', CURRENT_DATE - 3, '14:00', '22:00', 'crewx_assisted', 'completed', true),
    (evt_4, cp_3, cat_expo, 'Bengaluru Mobility Tech Expo', '3-day EV & mobility product showcase requiring registration & promo crew.', 'Bengaluru', 'BIEC Exhibition Centre', 'Tumkur Rd, Madavara, Bengaluru 562123', 13.0625, 77.4754, 'https://maps.google.com/?q=13.0625,77.4754', CURRENT_DATE + 15, '08:30', '18:30', 'crewx_assisted', 'quotation_sent', false)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.event_requirements (id, event_id, job_role, quantity_required, quantity_filled, required_skills, min_experience_years, languages_required, dress_code, working_hours, break_details, worker_payout_per_person, transport_provided, transport_details, food_provided, food_details, recruitment_mode, status)
  VALUES
    (req_1, evt_1, 'Promoters', 20, 4, ARRAY['Promoter', 'Brand Activation'], 1, ARRAY['Tamil', 'English'], 'Black blazer & formal shoes', 8, '45-min lunch + two 15-min tea breaks', 1200.00, true, 'Shuttle from Guindy Metro', true, 'Breakfast, lunch & evening snacks', 'crewx_assisted', 'open'),
    (req_2, evt_1, 'Hospitality Staff', 10, 2, ARRAY['Hospitality', 'Guest Relations'], 1, ARRAY['English', 'Tamil'], 'CREWX formal hospitality attire', 8, '45-min lunch break', 1500.00, true, 'Shuttle from Guindy Metro', true, 'Full catering included', 'crewx_assisted', 'open'),
    (req_3, evt_1, 'Technical Crew', 4, 1, ARRAY['Stage Technical', 'Audio Visual'], 2, ARRAY['English'], 'All-black crew tee & cargo', 10, 'Staggered 1-hr meal break', 2500.00, false, null, true, 'All meals on site', 'crewx_assisted', 'open'),
    (req_4, evt_2, 'Registration Staff', 8, 2, ARRAY['Registration Desk', 'Check-in Scanning'], 1, ARRAY['English', 'Tamil'], 'Festival branded tee provided', 8, '45-min dinner break', 1400.00, false, null, true, 'Dinner & hydration packs', 'direct_selection', 'open'),
    (req_5, evt_3, 'Brand Promoters', 10, 10, ARRAY['Promoter', 'Crowd Management'], 1, ARRAY['Tamil', 'English'], 'Team jersey provided', 8, '30-min meal break', 2000.00, true, 'Drop after 10:30 PM', true, 'Dinner provided', 'crewx_assisted', 'filled'),
    (req_6, evt_4, 'Expo Ambassadors', 15, 0, ARRAY['Promoter', 'Registration Desk'], 1, ARRAY['English', 'Kannada', 'Hindi'], 'Business formal', 9, '1-hr lunch break', 1600.00, false, null, true, 'Lunch & coffee', 'crewx_assisted', 'open')
  ON CONFLICT (id) DO NOTHING;

  -- 5. Quotations & Immutable Commission Snapshots (covering 10%-40% scenarios)
  INSERT INTO public.quotations (id, event_id, client_id, quotation_number, worker_payout_total, platform_fee_amount, tax_amount, total_amount, advance_amount, remaining_balance, status, approved_at, created_by)
  VALUES
    (q_1, evt_1, cp_1, 'QT-2026-CH001', 49000.00, 9800.00, 1764.00, 60564.00, 30282.00, 30282.00, 'approved', now() - interval '2 days', u_ops_manager),
    (q_2, evt_3, cp_2, 'QT-2026-CH002', 20000.00, 4000.00, 720.00, 24720.00, 12360.00, 12360.00, 'approved', now() - interval '6 days', u_ops_manager),
    (q_3, evt_4, cp_3, 'QT-2026-BL003', 24000.00, 6000.00, 1080.00, 31080.00, 15540.00, 15540.00, 'sent', null, u_ops_manager)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.bookings (id, event_id, client_id, quotation_id, booking_code, status, recruitment_mode, confirmed_at)
  VALUES
    (b_1, evt_1, cp_1, q_1, 'CRX-2026-1001', 'confirmed', 'crewx_assisted', now() - interval '1 day'),
    (b_2, evt_3, cp_2, q_2, 'CRX-2026-1002', 'completed', 'crewx_assisted', now() - interval '5 days')
  ON CONFLICT (id) DO NOTHING;

  -- Immutable commission snapshots
  INSERT INTO public.commission_snapshots (quotation_id, booking_id, event_id, commission_rule_id, commission_percent, worker_payout_total, crewx_commission_amount, client_subtotal, tax_percent, tax_amount, client_grand_total, calculation_basis, is_locked, created_by)
  VALUES
    (q_1, b_1, evt_1, rule_def, 20.00, 49000.00, 9800.00, 58800.00, 18.00, 1764.00, 60564.00, 'worker_payout_total (49000) + 20% crewx_commission (9800) + 18% gst (1764)', true, u_finance_admin),
    (q_2, b_2, evt_3, rule_def, 20.00, 20000.00, 4000.00, 24000.00, 18.00, 720.00, 24720.00, 'worker_payout_total (20000) + 20% crewx_commission (4000) + 18% gst (720)', true, u_finance_admin),
    (q_3, null, evt_4, rule_tech, 25.00, 24000.00, 6000.00, 30000.00, 18.00, 1080.00, 31080.00, 'worker_payout_total (24000) + 25% crewx_commission (6000) + 18% gst (1080)', true, u_finance_admin)
  ON CONFLICT DO NOTHING;

  -- 6. Sample Applications, Booking Workers, Attendance & Payouts
  INSERT INTO public.job_applications (requirement_id, event_id, freelancer_id, status, cover_note)
  VALUES
    (req_1, evt_1, '31000000-0000-0000-0000-000000000001'::uuid, 'selected', 'Worked 12+ corporate trade events in Chennai Trade Centre.'),
    (req_2, evt_1, '31000000-0000-0000-0000-000000000002'::uuid, 'shortlisted', 'Hospitality graduate fluent in English and Tamil.'),
    (req_3, evt_1, '31000000-0000-0000-0000-000000000003'::uuid, 'applied', 'Certified AV and stage lighting technician.'),
    (req_4, evt_2, '31000000-0000-0000-0000-000000000004'::uuid, 'under_review', 'Experienced QR check-in coordinator.')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.booking_workers (id, booking_id, requirement_id, freelancer_id, agreed_worker_payout, status, reporting_location, reporting_time, coordinator_name, coordinator_phone, checkin_otp, confirmed_at)
  VALUES
    (bw_1, b_1, req_1, '31000000-0000-0000-0000-000000000001'::uuid, 1200.00, 'accepted', 'Chennai Trade Centre Gate 2', '08:15', 'Senthil Kumar', '+919840000003', '482910', now()),
    (bw_2, b_2, req_5, '31000000-0000-0000-0000-000000000001'::uuid, 2000.00, 'completed', 'Chepauk Gate 4', '13:15', 'Priya Dharshini', '+919840000004', '119042', now() - interval '4 days'),
    (bw_3, b_2, req_5, '31000000-0000-0000-0000-000000000005'::uuid, 2000.00, 'completed', 'Chepauk Gate 4', '13:15', 'Priya Dharshini', '+919840000004', '774312', now() - interval '4 days')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.attendance_records (booking_worker_id, booking_id, event_id, freelancer_id, status, check_in_at, check_in_method, check_out_at, verified_by, verified_at)
  VALUES
    (bw_1, b_1, evt_1, '31000000-0000-0000-0000-000000000001'::uuid, 'scheduled', null, null, null, null, null),
    (bw_2, b_2, evt_3, '31000000-0000-0000-0000-000000000001'::uuid, 'verified', now() - interval '3 days 8 hours', 'otp', now() - interval '3 days', u_ops_exec, now() - interval '2 days'),
    (bw_3, b_2, evt_3, '31000000-0000-0000-0000-000000000005'::uuid, 'verified', now() - interval '3 days 8 hours', 'otp', now() - interval '3 days', u_ops_exec, now() - interval '2 days')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.event_completion_records (event_id, booking_id, total_assigned, total_verified_present, total_no_shows, completion_notes, verified_by)
  VALUES (evt_3, b_2, 10, 10, 0, 'All 10 promoters completed full shift cleanly.', u_ops_manager)
  ON CONFLICT DO NOTHING;

  -- 7. Payments, Ledger & Payouts
  INSERT INTO public.payments (id, booking_id, quotation_id, client_id, payment_type, amount_due, amount_paid, status)
  VALUES
    (pay_1, b_1, q_1, cp_1, 'advance', 60564.00, 30282.00, 'partial_paid'),
    (pay_2, b_2, q_2, cp_2, 'full', 24720.00, 24720.00, 'paid')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.payment_transactions (payment_id, provider_name, provider_order_id, provider_payment_id, transaction_reference, idempotency_key, amount, status)
  VALUES
    (pay_1, 'sandbox_test', 'sbx_ord_1001', 'sbx_pay_1001', 'CRX-TXN-2026-001', 'idem-seed-001', 30282.00, 'captured'),
    (pay_2, 'sandbox_test', 'sbx_ord_1002', 'sbx_pay_1002', 'CRX-TXN-2026-002', 'idem-seed-002', 24720.00, 'captured')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.financial_ledger (reference_id, entry_type, direction, amount, event_id, booking_id, payment_id, description)
  VALUES
    ('CRX-TXN-2026-002-COLL', 'client_funds_received', 'debit', 24720.00, evt_3, b_2, pay_2, 'Client funds received for Chepauk Fan Park'),
    ('CRX-TXN-2026-002-WPL', 'worker_payout_liability', 'credit', 20000.00, evt_3, b_2, pay_2, 'Worker payout liability (100% protected)'),
    ('CRX-TXN-2026-002-REV', 'crewx_platform_revenue', 'credit', 4000.00, evt_3, b_2, pay_2, 'CREWX 20% commission revenue'),
    ('CRX-TXN-2026-002-TAX', 'tax_liability', 'credit', 720.00, evt_3, b_2, pay_2, '18% GST on platform commission')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.invoices (invoice_number, client_id, booking_id, quotation_id, subtotal_amount, tax_amount, total_amount, status)
  VALUES
    ('INV-2026-0001', cp_2, b_2, q_2, 24000.00, 720.00, 24720.00, 'paid'),
    ('INV-2026-0002', cp_1, b_1, q_1, 58800.00, 1764.00, 60564.00, 'partially_paid')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.worker_payouts (booking_worker_id, booking_id, event_id, freelancer_id, gross_amount, deductions_amount, net_payout_amount, status, provider_name, transaction_reference, idempotency_key, verified_by, approved_by, paid_at)
  VALUES
    (bw_2, b_2, evt_3, '31000000-0000-0000-0000-000000000001'::uuid, 2000.00, 0.00, 2000.00, 'paid', 'sandbox_test', 'POUT-2026-001', 'pout-seed-001', u_ops_exec, u_finance_admin, now() - interval '1 day'),
    (bw_3, b_2, evt_3, '31000000-0000-0000-0000-000000000005'::uuid, 2000.00, 0.00, 2000.00, 'approved', 'sandbox_test', null, 'pout-seed-002', u_ops_exec, u_finance_admin, null)
  ON CONFLICT DO NOTHING;

  -- 8. Ads, Support Tickets, Notifications, Reviews
  INSERT INTO public.advertisements (title, banner_url, target_url, placement, target_audience, starts_at, ends_at, impressions_count, clicks_count, is_active, created_by)
  VALUES
    ('Chennai Mega Wedding Season â€” Book Verified Hospitality Crew', 'https://placehold.co/1200x400/111111/FF6B2C?text=CREWX+Chennai+Events', 'https://crewx.in/events', 'client_home', 'client', now() - interval '5 days', now() + interval '25 days', 1420, 96, true, u_super_admin),
    ('Zero Subscription Fees for Verified Event Crew', 'https://placehold.co/1200x400/FF6B2C/FFFFFF?text=EVERY+EVENT+EVERY+CREW', 'https://crewx.in/crew', 'manpower_home', 'freelancer', now() - interval '5 days', now() + interval '25 days', 3890, 412, true, u_super_admin);

  INSERT INTO public.support_tickets (ticket_number, created_by, assigned_to, category, priority, status, subject, description, event_id)
  VALUES
    ('TKT-2026-001', u_client_1, u_ops_exec, 'client_complaint', 'medium', 'in_progress', 'Need 2 backup promoters on standby', 'Requesting two standby promoters for Gate 1 VIP check-in.', evt_1),
    ('TKT-2026-002', '30000000-0000-0000-0000-000000000005'::uuid, u_ops_manager, 'payment_issue', 'high', 'open', 'Payout bank settlement ETA check', 'Chepauk event attendance verified; checking payout release timeline.', evt_3)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.notifications (user_id, title, body, type, reference_type, reference_id)
  VALUES
    (u_client_1, '4 Promoters Shortlisted', 'Operations shortlisted 4 verified promoters for Coromandel Annual Day.', 'worker_selected', 'event', evt_1),
    ('30000000-0000-0000-0000-000000000001'::uuid, 'Payout Completed', 'â‚¹2,000 for Chepauk T20 Fan Park has been settled (Ref: POUT-2026-001).', 'payout_completed', 'event', evt_3);

  INSERT INTO public.reviews (booking_id, event_id, reviewer_id, reviewee_id, reviewer_role, rating, comment)
  VALUES
    (b_2, evt_3, u_client_2, '30000000-0000-0000-0000-000000000001'::uuid, 'client', 5, 'Punctual, energetic crowd handling throughout the match.'),
    (b_2, evt_3, '30000000-0000-0000-0000-000000000001'::uuid, u_client_2, 'freelancer', 5, 'Clear reporting instructions, great food & prompt payout.')
  ON CONFLICT DO NOTHING;
END $$;

