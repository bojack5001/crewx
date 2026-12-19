'use client';

import Link from 'next/link';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ClientProfilePage() {
  const { db, activeClientId } = useCrewx();
  const c = db.clients.find((x) => x.id === activeClientId) ?? db.clients[0];
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex justify-between items-start">
          <div><h1 className="text-xl font-black text-[#111111]">{c.companyName}</h1><p className="text-xs text-gray-500 mt-1">{c.contactPerson} · {c.contactPhone} · {c.contactEmail}</p></div>
          <StatusBadge status={c.verificationStatus} />
        </div>
        <p className="text-xs text-gray-600 mt-3">{c.billingAddress}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-bold">
        <Link href="/client/company" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Company Details & GSTIN</Link>
        <Link href="/client/verification" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Company Verification</Link>
        <Link href="/client/quotations" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Quotations</Link>
        <Link href="/client/payments" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Payments</Link>
        <Link href="/client/invoices" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Invoices</Link>
        <Link href="/client/reports" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Event Reports</Link>
        <Link href="/client/support" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Support Desk</Link>
        <Link href="/client/settings" className="p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#FF6B2C]">Settings</Link>
      </div>
    </div>
  );
}
