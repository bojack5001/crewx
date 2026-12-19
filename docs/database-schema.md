# CREWX Database Schema

All schema migrations live in `supabase/migrations/` and create 38 normalized tables with foreign keys, indexes, check constraints, triggers, and Row Level Security.

## Domains

1. **Authentication & Users (`202612190001_auth_and_users.sql`)**
   - `profiles`, `role_permissions`, `user_roles`, `client_profiles`, `freelancer_profiles`, `company_documents`, `freelancer_documents`, `verification_records`
   - Includes `prevent_role_self_escalation()` trigger and `handle_new_auth_user()` trigger.

2. **Events & Recruitment (`202612190002_events_and_recruitment.sql`)**
   - `event_categories` (all 16 categories pre-seeded), `events`, `event_requirements`, `job_applications`, `shortlists`, `bookings`, `booking_workers`, `worker_availability`, `attendance_records`, `event_completion_records`
   - Includes `prevent_worker_booking_overlap()` trigger.

3. **Financial Management (`202612190003_financial_management.sql`)**
   - `commission_settings`, `commission_rules`, `quotations`, `quotation_items`, `commission_snapshots`, `payments`, `payment_transactions`, `worker_payouts`, `financial_ledger`, `refunds`, `invoices`
   - Enforces `CHECK (commission_percent >= 10.00 AND commission_percent <= 40.00)` and `enforce_commission_snapshot_immutability()`.

4. **Platform Management (`202612190004_platform_management.sql`)**
   - `subscription_plans`, `subscriptions`, `advertisements`, `notifications`, `reviews`, `support_tickets`, `support_messages`, `audit_logs`, `system_settings`
   - Automatic `audit_commission_changes()` trigger on commission rule/setting mutations.
