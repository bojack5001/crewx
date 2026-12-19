'use client';

import { ROLE_PERMISSION_MATRIX, getRoleDisplayName } from '@crewx/business-logic';
import type { UserRole } from '@crewx/shared-types';

const ROLES: UserRole[] = ['super_admin', 'admin', 'finance_admin', 'operations_manager', 'operations_executive', 'support_executive', 'client', 'freelancer'];

export default function AdminRolesPermissionsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Roles & Permissions Matrix (RBAC)</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ROLES.map((r) => (
          <div key={r} className="bg-white rounded-2xl border border-gray-200 p-5">
            <h3 className="font-bold text-sm text-[#111111]">{getRoleDisplayName(r)}</h3>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {ROLE_PERMISSION_MATRIX[r].map((p) => (
                <span key={p} className="px-2 py-0.5 rounded bg-gray-100 text-[10px] font-mono">{p}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
