# CREWX Security & Compliance Architecture

1. **Row Level Security (RLS):** Enabled on all 38 tables in `supabase/migrations/202612190005_rls_and_storage.sql`.
2. **Portal & Role Isolation:**
   - `client` and `freelancer` users are blocked from `operations-web` and `admin-web` both in UI guards and PostgreSQL RLS policies.
   - `operations_manager`, `operations_executive`, and `support_executive` cannot read or mutate `commission_settings`, `commission_rules`, `commission_snapshots`, or `financial_ledger`.
   - `freelancer_candidate_cards` view exposes only safe hiring fields to clients, never bank/UPI details, DOB, or identity documents.
3. **Privilege Escalation Prevention:** `prevent_role_self_escalation()` trigger blocks non-admin users from assigning any role other than self-registered `client` or `freelancer`.
4. **Private Document Storage:** `company-documents`, `freelancer-documents`, and `invoices` buckets are private and served exclusively via short-lived signed URLs (`get-signed-url`).
5. **Payment & Payout Integrity:**
   - Never exposes `SUPABASE_SERVICE_ROLE_KEY` to any frontend app.
   - Webhook signatures are verified with HMAC-SHA256.
   - Payouts remain in `processing` until confirmed via provider webhook.
   - Indian marketplace compliance: before enabling live third-party fund collection, onboard with a RBI-compliant marketplace split-settlement provider (e.g., Razorpay Route or Cashfree Easy Split).
