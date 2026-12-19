-- ============================================================================
-- CREWX Platform — Migration 0001: Authentication, RBAC & User Profiles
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
