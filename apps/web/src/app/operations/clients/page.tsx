'use client';

import Link from 'next/link';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function OpsClientsPage() {
  const { db, setClientVerification } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Clients ({db.clients.length})</h1>
      <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b bg-gray-50 text-xs uppercase text-gray-500"><th className="p-3.5">Company</th><th className="p-3.5">Contact</th><th className="p-3.5">City</th><th className="p-3.5">Status</th><th className="p-3.5 text-right">Actions</th></tr></thead>
          <tbody className="divide-y">
            {db.clients.map((c) => (
              <tr key={c.id}>
                <td className="p-3.5 font-bold"><Link href={`/operations/clients/${c.id}`} className="hover:text-[#FF6B2C]">{c.companyName}</Link></td>
                <td className="p-3.5 text-xs">{c.contactPerson}<br />{c.contactPhone}</td>
                <td className="p-3.5 text-xs">{c.city}</td>
                <td className="p-3.5"><StatusBadge status={c.verificationStatus} /></td>
                <td className="p-3.5 text-right space-x-2">
                  {c.verificationStatus !== 'verified' && <button onClick={() => setClientVerification(c.id, 'verified')} className="px-2.5 py-1 rounded-lg bg-[#16A34A] text-white text-xs font-bold">Verify</button>}
                  <Link href={`/operations/clients/${c.id}`} className="px-2.5 py-1 rounded-lg border border-gray-300 text-xs font-bold">View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
