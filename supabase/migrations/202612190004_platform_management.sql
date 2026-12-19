-- ============================================================================
-- CREWX Platform — Migration 0004: Subscriptions, Ads, Support, Audit & Settings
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
