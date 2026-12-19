# CREWX Edge Functions & API Reference

All Edge Functions are located in `supabase/functions/` and enforce JWT authentication, RBAC checks, and idempotency where applicable.

| Function | Caller Roles | Purpose |
|---|---|---|
| `calculate-quotation` | Client owner, Ops Manager, Admin, Finance Admin | Resolves approved commission rule (10%–40%), computes quotation + GST, creates `quotations`, `quotation_items`, and locks `commission_snapshots`. |
| `confirm-booking` | Client owner, Ops Manager, Ops Exec, Admin | Creates `bookings` & `booking_workers`, links `commission_snapshots`, initializes `attendance_records`, notifies workers. |
| `update-commission` | Super Admin, Admin, Finance Admin ONLY | Validates 10%–40% bounds and audit reason, updates `commission_rules`, writes `audit_logs`, preserves existing confirmed snapshots. |
| `payment-webhook` | Payment Provider (HMAC verified) | Idempotent handler (`x-idempotency-key`) updating `payments`, `payment_transactions`, `worker_payouts`, and `financial_ledger`. |
| `process-payout` | Super Admin, Admin, Finance Admin ONLY | Verifies attendance completion, enforces idempotency, dispatches payout into `processing` state via payment adapter. |
| `attendance-checkin` | Assigned Freelancer | Validates 6-digit OTP for check-in and records check-out timestamps on `attendance_records`. |
| `get-signed-url` | Document Owner or Ops/Admin Staff | Generates 60-second signed URLs for private buckets (`company-documents`, `freelancer-documents`, `invoices`). |
