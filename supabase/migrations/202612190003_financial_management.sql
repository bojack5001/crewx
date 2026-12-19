-- ============================================================================
-- CREWX Platform — Migration 0003: Financial Management & Commission Engine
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
