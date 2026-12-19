# CREWX Platform Architecture

**Brand Tagline:** EVERY EVENT. EVERY CREW.

## Monorepo Topology

```
crewx/
  apps/
    client-mobile/       # Expo React Native app for event organisers & brands
    manpower-mobile/     # Expo React Native app for freelance event crew
    operations-web/      # Next.js portal (operations.crewx.in)
    admin-web/           # Next.js executive & finance portal (admin.crewx.in)
  packages/
    shared-types/        # Canonical TypeScript types, roles, permissions, enums
    shared-validation/   # Zod schemas shared across mobile, web, and backend
    business-logic/      # Commission engine (10%-40%), ledger allocator, RBAC, payment adapter
    shared-ui/           # Brand palette, typography, status badge tokens
  supabase/
    migrations/          # Normalized 38-table PostgreSQL schema + RLS + Storage + Realtime
    functions/           # Deno Edge Functions (quotation, booking, commission, webhooks, payouts)
    seed.sql             # Chennai & Bengaluru pilot test dataset
```

## Core Architectural Principles

1. **Single Shared Backend:** All 4 client/staff applications connect exclusively to one Supabase project (PostgreSQL + Auth + Storage + Realtime + Edge Functions).
2. **Server-Side Financial Authority:** Quotations, commission resolution (10%–40%), immutable booking snapshots, and payouts are computed and verified in Supabase Edge Functions and PostgreSQL constraints/triggers — never trusted from frontend submissions.
3. **Worker Payout Protection:** `CREWX Commission = Worker Payout Total × Commission %`. `Client Subtotal = Worker Payout Total + CREWX Commission`. Commission is never deducted from the worker's agreed payout.
4. **Separated Double-Entry Ledger:** Client collections are split across `client_funds_received`, `worker_payout_liability`, `crewx_platform_revenue`, `tax_liability`, and `gateway_charge`.
