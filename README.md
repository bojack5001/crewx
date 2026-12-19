# CREWX — Complete Event Workforce Marketplace Platform

**Tagline:** EVERY EVENT. EVERY CREW.

CREWX directly connects event organisers and clients with verified freelance event professionals across India (ready for Chennai pilot and Bengaluru expansion), eliminating unnecessary recruitment broker chains with transparent pricing and protected worker payouts.

## Applications & Packages

- `apps/client-mobile` — Expo React Native app for event organisers & brands
- `apps/manpower-mobile` — Expo React Native app for freelance event crew (zero subscription fees)
- `apps/operations-web` — Next.js Operations Dashboard (`operations.crewx.in`)
- `apps/admin-web` — Next.js Admin & Finance Dashboard (`admin.crewx.in`)
- `packages/shared-types` — Canonical domain types & enums
- `packages/shared-validation` — Zod schemas for all forms & Edge Functions
- `packages/business-logic` — 10%–40% commission engine, double-entry ledger, RBAC, payment adapter
- `packages/shared-ui` — CREWX design tokens & status helpers
- `supabase/` — 5 normalized SQL migrations (38 tables + RLS + Storage + Realtime), 7 Edge Functions, and `seed.sql`

## Quick Start

1. Copy `.env.example` to `.env` and populate your Supabase URL & anon key.
2. Install dependencies:
   ```bash
   npm install --workspaces --include-workspace-root
   ```
3. Build shared packages and run unit tests:
   ```bash
   npm run build:packages
   npm test
   ```
4. Run Web Portals locally:
   ```bash
   npm run dev:ops     # http://localhost:3001
   npm run dev:admin   # http://localhost:3002
   ```
5. Run Mobile Apps locally:
   ```bash
   npm run dev:client
   npm run dev:manpower
   ```

## Seeded Pilot Test Accounts (`supabase/seed.sql`)

Password for `jagan.admin@crewx.in` and `jagan@crewx.in`: `jagan@5001`  
Password for remaining seeded accounts: `CrewX@Pilot2026!`

- **Super Admin:** `jagan.admin@crewx.in`
- **Finance Admin:** `finance@crewx.in`
- **Operations Manager:** `jagan@crewx.in`
- **Operations Executive:** `ops.exec@crewx.in`
- **Clients:** `events@coromandeltech.in`, `brand@madraslive.in`, `ops@bengaluruexpo.in`
- **Freelancers:** `crew1@crewx.in` through `crew20@crewx.in`

## Documentation

- [Architecture](docs/architecture.md)
- [Database Schema](docs/database-schema.md)
- [API Documentation](docs/api-documentation.md)
- [Security](docs/security.md)
- [Deployment](docs/deployment.md)
