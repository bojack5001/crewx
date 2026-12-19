'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Shield, Ban, CheckCircle } from 'lucide-react';
import type { Profile, UserRole } from '@crewx/shared-types';
import { getRoleDisplayName } from '@crewx/business-logic';
import { getSupabaseClient } from '@/lib/supabase';
import { useAdminAuth } from '@/components/auth-provider';
import { StatusBadge, LoadingState, ErrorBanner } from '@/components/ui';

interface UserWithRoles extends Profile {
  user_roles?: Array<{ role: UserRole; is_active: boolean }>;
}

const ALL_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'finance_admin',
  'operations_manager',
  'operations_executive',
  'support_executive',
  'client',
  'freelancer',
];

export default function AdminUsersPage() {
  const { can, user } = useAdminAuth();
  const [users, setUsers] = useState<UserWithRoles[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error: uErr } = await supabase
        .from('profiles')
        .select('*, user_roles(role, is_active)')
        .order('created_at', { ascending: false });
      if (uErr) throw uErr;
      setUsers((data ?? []) as UserWithRoles[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleSuspend = async (target: UserWithRoles) => {
    if (!can('users.suspend')) return;
    const supabase = getSupabaseClient();
    await supabase
      .from('profiles')
      .update({ is_suspended: !target.is_suspended })
      .eq('id', target.id);
    setMsg(`User ${target.full_name || target.email} ${target.is_suspended ? 'activated' : 'suspended'}.`);
    loadUsers();
  };

  const assignRole = async (targetUserId: string, role: UserRole) => {
    if (!can('roles.assign')) return;
    const supabase = getSupabaseClient();
    await supabase.from('user_roles').upsert(
      { user_id: targetUserId, role, assigned_by: user?.id, is_active: true },
      { onConflict: 'user_id,role' }
    );
    setMsg(`Role "${getRoleDisplayName(role)}" assigned.`);
    loadUsers();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadUsers} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111111]">User & Role Management (RBAC)</h1>
        <p className="text-sm text-gray-500">
          Manage all 8 platform roles, account status, and role-based permissions
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-xs font-medium text-green-800">
          {msg}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-xs uppercase text-gray-500 bg-gray-50">
              <th className="py-3.5 px-4">User</th>
              <th className="py-3.5 px-4">City</th>
              <th className="py-3.5 px-4">Assigned Roles</th>
              <th className="py-3.5 px-4">Last Login</th>
              <th className="py-3.5 px-4">Account</th>
              <th className="py-3.5 px-4 text-right">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => {
              const activeRoles = (u.user_roles ?? []).filter((r) => r.is_active).map((r) => r.role);
              return (
                <tr key={u.id}>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold">{u.full_name || 'Unnamed User'}</p>
                    <p className="text-xs text-gray-500">{u.email || u.phone}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs">{u.city || '—'}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1">
                      {activeRoles.map((r) => (
                        <span
                          key={r}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 text-xs font-semibold"
                        >
                          <Shield className="w-3 h-3 text-[#FF6B2C]" />
                          {getRoleDisplayName(r)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-gray-500">
                    {u.last_login_at ? new Date(u.last_login_at).toLocaleDateString('en-IN') : 'Never'}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={u.is_suspended ? 'suspended' : 'active'} />
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                    {can('roles.assign') && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) assignRole(u.id, e.target.value as UserRole);
                        }}
                        className="px-2 py-1 rounded-lg border border-gray-300 text-xs bg-white"
                      >
                        <option value="">+ Assign Role</option>
                        {ALL_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {getRoleDisplayName(r)}
                          </option>
                        ))}
                      </select>
                    )}
                    {can('users.suspend') && (
                      <button
                        onClick={() => toggleSuspend(u)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          u.is_suspended
                            ? 'bg-green-600 text-white'
                            : 'border border-red-200 text-red-700 hover:bg-red-50'
                        }`}
                      >
                        {u.is_suspended ? <CheckCircle className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                        {u.is_suspended ? 'Activate' : 'Suspend'}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
