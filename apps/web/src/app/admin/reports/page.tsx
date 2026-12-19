'use client';

import * as XLSX from 'xlsx';
import { useCrewx } from '@/lib/crewx-context';

export default function AdminReportsPage() {
  const { db } = useCrewx();
  const exportCsv = (name: string, rows: object[]) => {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 30));
    XLSX.writeFile(wb, `crewx-${name}.xlsx`);
  };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Reports & Excel Exports</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[
          ['clients', db.clients],
          ['freelancers', db.freelancers],
          ['events', db.events],
          ['commissions', db.commissionSnapshots],
          ['payments', db.payments],
          ['payouts', db.payouts],
        ].map(([name, rows]) => (
          <div key={name as string} className="bg-white rounded-2xl border border-gray-200 p-4 flex justify-between items-center">
            <span className="font-bold text-sm capitalize">{name as string} Report ({(rows as object[]).length} rows)</span>
            <button onClick={() => exportCsv(name as string, rows as object[])} className="px-3 py-1.5 rounded-lg bg-[#111111] text-white text-xs font-bold">Export .xlsx</button>
          </div>
        ))}
      </div>
    </div>
  );
}
