# CREWX — EVERY EVENT. EVERY CREW.

**One single Next.js project · Four complete portals · One Supabase database · One GitHub repository · One Vercel deployment.**

## Portal Routes (Single Domain)

| Portal | Route | Purpose |
|---|---|---|
| **Main Website** | `/` | Public marketing site, discovery search, categories & role entry points |
| **Client Portal** | `/client` | Post events, multi-role manpower requests, direct/assisted hiring, quotes & invoices |
| **Manpower Portal** | `/manpower` | Free job discovery, applications, availability calendar, OTP check-in & transparent earnings |
| **Operations Portal** | `/operations` | Recruitment control centre, verification queue, deployment, attendance & replacements |
| **Admin Portal** | `/admin` | Executive analytics, 10%–40% commission engine, finance ledger, payouts, RBAC & audit logs |

## Quick Start (One Command)

```bash
npm install
npm run dev
```

Terminal output prints all portal URLs:
- Main Website: `http://localhost:3000`
- Client Portal: `http://localhost:3000/client`
- Manpower Portal: `http://localhost:3000/manpower`
- Operations Portal: `http://localhost:3000/operations`
- Admin Portal: `http://localhost:3000/admin`

## Scripts

- `npm run dev` — Start the unified development server
- `npm run build` — Production build (Vercel default)
- `npm run start` — Start production server
- `npm run typecheck` — Run TypeScript validation
- `npm run lint` — Run ESLint

## Supabase Setup

1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. Run `supabase/setup_all.sql` in your Supabase SQL Editor (creates all 38 tables, RLS policies, storage buckets, and pilot seed accounts).

## Vercel Deployment (Single Project)

1. Import `https://github.com/bojack5001/crewx` in Vercel.
2. Keep **Root Directory** as `./` (project root — Next.js preset).
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Environment Variables.
4. Click **Deploy**. All four portals deploy together on one domain.
