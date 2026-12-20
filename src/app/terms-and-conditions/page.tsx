import type { Metadata } from 'next';
import { TermsOfServiceContent } from '@/components/LegalPages';

export const metadata: Metadata = {
  title: 'Terms of Service | CREWX',
  description:
    'CREWX Terms of Service covering clients, event crew, bookings, payments, cancellations, payouts, responsibilities, and disputes.',
};

export default function TermsAndConditionsPage() {
  return <TermsOfServiceContent />;
}
