'use client';

import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';
import { getRoleDisplayName } from '@crewx/business-logic';

export default function AdminUsersPage() {
  const { db, toggleUserSuspend } = useCrewx();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Users ({db.users.length})</h1>
      <div className="bg-white rounded-2xl border border-gray-200 p-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-gray-500"><th className="py-2">Name</th><th className="py-2">Email</th><th className="py-2">Role</th><th className="py-2">Status</th><th className="py-2 text-right">Action</th></tr></thead>
          <tbody className="divide-y">{db.users.map((u) => (<tr key={u.id}><td className="py-2.5 font-bold">{u.name}</td><td className="py-2.5 text-xs">{u.email}</td><td className="py-2.5 text-xs">{getRoleDisplayName(u.role)}</td><td className="py-2.5"><StatusBadge status={u.status} /></td><td className="py-2.5 text-right"><button onClick={() => toggleUserSuspend(u.id)} className="px-2.5 py-1 rounded-lg border border-gray-300 text-xs font-bold">{u.status === 'active' ? 'Suspend' : 'Activate'}</button></td></tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
