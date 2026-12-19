import { PublicShell } from '@/components/shells';

export default function TermsPage() {
  return (
    <PublicShell>
      <div className="max-w-3xl mx-auto px-4 py-14 space-y-4">
        <h1 className="text-3xl font-black text-[#111111]">Terms & Conditions</h1>
        <p className="text-sm text-gray-600 leading-relaxed">
          CREWX operates a transparent workforce marketplace where the agreed worker payout is strictly preserved and never reduced by platform commission. Client service commissions range between 10% and 40%, disclosed prior to quotation confirmation and locked immutably per booking.
        </p>
      </div>
    </PublicShell>
  );
}
