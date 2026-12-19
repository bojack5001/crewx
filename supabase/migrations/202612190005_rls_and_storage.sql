-- ============================================================================
-- CREWX Platform — Migration 0005: Row Level Security, Storage & Realtime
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
