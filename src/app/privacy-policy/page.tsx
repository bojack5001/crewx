import type { Metadata } from 'next';
import { PrivacyPolicyContent } from '@/components/LegalPages';

export const metadata: Metadata = {
  title: 'Privacy Policy | CREWX',
  description:
    'CREWX Privacy Policy covering account information, Google Sign-In, personal data collection, Supabase storage, retention, deletion, and sharing.',
};

export default function PrivacyPolicyPage() {
  return <PrivacyPolicyContent />;
}
