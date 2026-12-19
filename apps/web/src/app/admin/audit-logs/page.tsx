'use client';

import { useCrewx } from '@/lib/crewx-context';

export default function AdminAuditLogsPage() {
  const { db } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Immutable Audit Logs ({db.auditLogs.length})</h1>
      <div className="space-y-2.5">
        {db.auditLogs.map((l) => (
          <div key={l.id} className="bg-white rounded-2xl border border-gray-200 p-4 text-xs">
            <div className="flex justify-between font-bold"><span>{l.action} · {l.entity}</span><span className="text-gray-500">{new Date(l.timestamp).toLocaleString('en-IN')}</span></div>
            <p className="text-gray-600 mt-1">Actor: {l.actor} ({l.role}) · {l.previousValue ? `${l.previousValue} → ` : ''}{l.newValue}</p>
            <p className="text-gray-500 mt-0.5">Reason: {l.reason}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
