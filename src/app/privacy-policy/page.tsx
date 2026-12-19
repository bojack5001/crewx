import { PublicShell } from '@/components/shells';

export default function PrivacyPolicyPage() {
  return (
    <PublicShell>
      <div className="max-w-3xl mx-auto px-4 py-14 space-y-4">
        <h1 className="text-3xl font-black text-[#111111]">Privacy Policy</h1>
        <p className="text-sm text-gray-600 leading-relaxed">
          CREWX stores identity verification documents and payout details securely inside private encrypted storage buckets accessible only via short-lived signed URLs by authorised personnel. Client accounts never receive workers&apos; private banking, DOB, or emergency contact information.
        </p>
      </div>
    </PublicShell>
  );
}
