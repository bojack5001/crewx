# CREWX Deployment Guide

## 1. Supabase Cloud Setup
1. Create a Supabase project and link it: `supabase link --project-ref <your-ref>`.
2. Push migrations: `supabase db push`.
3. Load pilot seed data (dev/staging only): `psql "$DATABASE_URL" -f supabase/seed.sql`.
4. Set Edge Function secrets:
   ```bash
   supabase secrets set PAYMENT_PROVIDER_MODE=sandbox_test PAYMENT_WEBHOOK_SECRET=your-secret
   ```
5. Deploy Edge Functions:
   ```bash
   supabase functions deploy calculate-quotation confirm-booking update-commission payment-webhook process-payout attendance-checkin get-signed-url
   ```

## 2. Web Dashboards on Vercel
- **Operations Web (`operations.crewx.in`)**: Root directory `apps/operations-web`, build command `npm run build`, env vars `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Admin Web (`admin.crewx.in`)**: Root directory `apps/admin-web`, build command `npm run build`, env vars `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## 3. Mobile Apps on Expo EAS
- Configure `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in EAS Secrets.
- Build Client APK/AAB: `cd apps/client-mobile && eas build --platform android --profile preview`
- Build Manpower APK/AAB: `cd apps/manpower-mobile && eas build --platform android --profile preview`
