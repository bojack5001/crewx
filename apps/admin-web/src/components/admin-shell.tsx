'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Percent,
  Landmark,
  Wallet,
  CreditCard,
  Megaphone,
  FileSpreadsheet,
  LogOut,
  Menu,
  X,
  ShieldAlert,
} from 'lucide-react';
import { canAccessPortal, getRoleDisplayName } from '@crewx/business-logic';
import { useAdminAuth } from './auth-provider';
import { CrewxLogo, LoadingState } from './ui';
import { AdminLoginScreen } from './login-screen';

const NAV_ITEMS = [
  { href: '/', label: 'Executive Dashboard', icon: LayoutDashboard },
  { href: '/commissions', label: 'Commission Engine (10–40%)', icon: Percent },
  { href: '/financials', label: 'Financials & Ledger', icon: Landmark },
  { href: '/payouts', label: 'Worker Payouts', icon: Wallet },
  { href: '/users', label: 'Users & RBAC', icon: Users },
  { href: '/subscriptions', label: 'Subscriptions', icon: CreditCard },
  { href: '/ads', label: 'Advertisements', icon: Megaphone },
  { href: '/reports', label: 'Reports & Exports', icon: FileSpreadsheet },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, profile, primaryRole, loading, error, signOut } = useAdminAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA]">
        <LoadingState message="Verifying CREWX Admin credentials..." />
      </div>
    );
  }

  if (!user) return <AdminLoginScreen />;

  if (!primaryRole || !canAccessPortal(primaryRole, 'admin_web')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-red-200 p-8 text-center shadow-sm">
          <ShieldAlert className="w-12 h-12 text-[#DC2626] mx-auto mb-3" />
          <h1 className="text-xl font-bold text-[#111111]">Restricted Admin Portal</h1>
          <p className="text-sm text-gray-600 mt-2">
            {error || 'Your role does not have permission to access admin.crewx.in.'}
          </p>
          <button
            onClick={signOut}
            className="mt-6 w-full py-2.5 rounded-xl bg-[#111111] text-white font-semibold text-sm"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const sidebar = (
    <div className="flex flex-col h-full bg-[#111111] text-white w-64">
      <div className="p-5 border-b border-white/10">
        <CrewxLogo subtitle="ADMIN" />
      </div>
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#FF6B2C] text-white shadow-sm'
                  : 'text-gray-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-white/10 bg-black/30">
        <div className="mb-3">
          <p className="text-sm font-semibold truncate">{profile?.full_name || user.email}</p>
          <p className="text-xs text-[#FF6B2C]">{getRoleDisplayName(primaryRole)}</p>
        </div>
        <button
          onClick={signOut}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-gray-200"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8FA]">
      <aside className="hidden lg:block shrink-0">{sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="relative z-10">{sidebar}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-gray-200 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-lg border border-gray-200 text-gray-700"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div>
              <h2 className="text-sm font-bold text-[#111111]">
                {NAV_ITEMS.find((i) => i.href === pathname)?.label ?? 'Admin'}
              </h2>
              <p className="text-xs text-gray-500">admin.crewx.in · High-Security Control Plane</p>
            </div>
          </div>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-black text-white">
            Commission Policy: 10%–40% Enforced
          </span>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
