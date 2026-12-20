import { redirect } from 'next/navigation';

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const sp = await searchParams;
  const isManpower = sp.role === 'freelancer' || sp.role === 'manpower';
  redirect(isManpower ? '/manpower/auth?view=signup' : '/client/auth?view=signup');
}
