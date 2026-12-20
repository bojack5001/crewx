import { redirect } from 'next/navigation';

export default function VerifyPage() {
  redirect('/client/auth');
}
