import { redirect } from 'next/navigation';

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const sp = await searchParams;
  const isManpower = sp.role === 'freelancer' || sp.role === 'manpower';
  redirect(isManpower ? '/manpower/auth?view=forgot' : '/client/auth?view=forgot');
}
