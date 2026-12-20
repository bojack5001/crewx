import { redirect } from 'next/navigation';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; mode?: string; view?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const isManpower = sp.role === 'freelancer' || sp.role === 'manpower';
  const base = isManpower ? '/manpower/auth' : '/client/auth';
  const params = new URLSearchParams();
  if (sp.view) params.set('view', sp.view);
  else if (sp.mode) params.set('view', sp.mode);
  if (sp.error) params.set('error', sp.error);
  const qs = params.toString();
  redirect(qs ? `${base}?${qs}` : base);
}
