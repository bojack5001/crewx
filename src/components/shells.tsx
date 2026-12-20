'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  CalendarDays,
  Users,
  BookmarkCheck,
  User,
  Bell,
  LifeBuoy,
  Briefcase,
  FileText,
  LayoutDashboard,
  Building2,
  ShieldCheck,
  UserCheck,
  ClipboardCheck,
  BarChart3,
  RefreshCw,
  Percent,
  Landmark,
  Wallet,
  CreditCard,
  Megaphone,
  History,
  Settings,
  Tags,
  RotateCcw,
  FileSpreadsheet,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { CrewxLogo, DemoBanner } from './ui';
import { useCrewx } from '@/lib/crewx-context';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA]">
      <DemoBanner />
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/">
            <CrewxLogo />
          </Link>
          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-gray-700">
            <Link href="/about" className="hover:text-[#FF6B2C]">About</Link>
            <Link href="/how-it-works" className="hover:text-[#FF6B2C]">How It Works</Link>
            <Link href="/for-clients" className="hover:text-[#FF6B2C]">For Clients</Link>
            <Link href="/for-freelancers" className="hover:text-[#FF6B2C]">For Freelancers</Link>
            <Link href="/event-categories" className="hover:text-[#FF6B2C]">Categories</Link>
            <Link href="/contact" className="hover:text-[#FF6B2C]">Contact</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/manpower/auth"
              className="px-3.5 py-2 rounded-xl border border-gray-300 text-xs font-bold text-[#111111] hover:bg-gray-50"
            >
              Manpower Login
            </Link>
            <Link
              href="/client/auth"
              className="px-3.5 py-2 rounded-xl bg-[#FF6B2C] hover:bg-[#E85A1E] text-white text-xs font-bold"
            >
              Client Login
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-[#111111] text-gray-300 py-12 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
          <div>
            <CrewxLogo dark />
            <p className="text-xs text-gray-400 mt-3">
              Chennai&apos;s independent event workforce marketplace. Direct hiring, transparent pricing, protected worker payouts.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3">Platform</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="/client/dashboard" className="hover:text-[#FF6B2C]">Client Portal</Link></li>
              <li><Link href="/manpower/dashboard" className="hover:text-[#FF6B2C]">Manpower App</Link></li>
              <li><Link href="/operations/dashboard" className="hover:text-[#FF6B2C]">Operations Dashboard</Link></li>
              <li><Link href="/admin/dashboard" className="hover:text-[#FF6B2C]">Admin Control Centre</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3">Company</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="/about" className="hover:text-[#FF6B2C]">About CREWX</Link></li>
              <li><Link href="/how-it-works" className="hover:text-[#FF6B2C]">How It Works</Link></li>
              <li><Link href="/event-categories" className="hover:text-[#FF6B2C]">Event Categories</Link></li>
              <li><Link href="/contact" className="hover:text-[#FF6B2C]">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3">Legal</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="/privacy" className="hover:text-[#FF6B2C]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#FF6B2C]">Terms of Service</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 pt-6 border-t border-white/10 text-xs text-gray-500 flex flex-wrap justify-between">
          <span>© 2026 CREWX. Launching in Chennai, Tamil Nadu · Expanding to Bengaluru.</span>
          <span>EVERY EVENT. EVERY CREW.</span>
        </div>
      </footer>
    </div>
  );
}

export function ClientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { db } = useCrewx();
  const unread = db.notifications.filter((n) => (n.role === 'client' || n.role === 'all') && !n.isRead).length;

  if (pathname === '/client/auth') {
    return <>{children}</>;
  }

  const handleSignOut = async () => {
    try {
      if (isSupabaseConfigured()) {
        await getSupabaseClient().auth.signOut();
      }
    } finally {
      router.replace('/client/auth');
    }
  };

  const bottomNav = [
    { href: '/client/dashboard', label: 'Home', icon: Home },
    { href: '/client/events', label: 'My Events', icon: CalendarDays },
    { href: '/client/candidates', label: 'Find Crew', icon: Users },
    { href: '/client/bookings', label: 'Bookings', icon: BookmarkCheck },
    { href: '/client/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] pb-20 md:pb-6">
      <DemoBanner />
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/client/dashboard"><CrewxLogo subtitle="CLIENT" /></Link>
          <div className="hidden md:flex items-center gap-4 text-xs font-bold text-gray-600">
            <Link href="/client/events/create" className="px-3 py-2 rounded-xl bg-[#FF6B2C] text-white hover:bg-[#E85A1E]">+ Post Event</Link>
            <Link href="/client/quotations" className="hover:text-[#FF6B2C]">Quotations</Link>
            <Link href="/client/payments" className="hover:text-[#FF6B2C]">Payments</Link>
            <Link href="/client/invoices" className="hover:text-[#FF6B2C]">Invoices</Link>
            <Link href="/client/reports" className="hover:text-[#FF6B2C]">Reports</Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/client/notifications" className="relative p-2 rounded-xl bg-gray-100 hover:bg-gray-200">
              <Bell className="w-4 h-4 text-[#111111]" />
              {unread > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#FF6B2C] text-white text-[10px] font-bold flex items-center justify-center">{unread}</span>}
            </Link>
            <Link href="/client/support" className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200" title="Support">
              <LifeBuoy className="w-4 h-4 text-[#111111]" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign Out"
              className="p-2 rounded-xl bg-gray-100 hover:bg-red-50 hover:text-red-600 text-[#111111] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">{children}</main>
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 md:hidden z-30">
        <div className="grid grid-cols-5 h-16">
          {bottomNav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center text-[10px] font-bold ${active ? 'text-[#FF6B2C]' : 'text-gray-500'}`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function ManpowerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { db } = useCrewx();
  const unread = db.notifications.filter((n) => (n.role === 'freelancer' || n.role === 'all') && !n.isRead).length;

  if (pathname === '/manpower/auth') {
    return <>{children}</>;
  }

  const handleSignOut = async () => {
    try {
      if (isSupabaseConfigured()) {
        await getSupabaseClient().auth.signOut();
      }
    } finally {
      router.replace('/manpower/auth');
    }
  };

  const bottomNav = [
    { href: '/manpower/dashboard', label: 'Home', icon: Home },
    { href: '/manpower/jobs', label: 'Find Jobs', icon: Briefcase },
    { href: '/manpower/applications', label: 'Applications', icon: FileText },
    { href: '/manpower/bookings', label: 'My Bookings', icon: BookmarkCheck },
    { href: '/manpower/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] pb-20 md:pb-6">
      <DemoBanner />
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/manpower/dashboard"><CrewxLogo subtitle="CREW" /></Link>
          <div className="hidden md:flex items-center gap-4 text-xs font-bold text-gray-600">
            <Link href="/manpower/jobs" className="px-3 py-2 rounded-xl bg-[#FF6B2C] text-white hover:bg-[#E85A1E]">Find Jobs</Link>
            <Link href="/manpower/availability" className="hover:text-[#FF6B2C]">Availability</Link>
            <Link href="/manpower/attendance" className="hover:text-[#FF6B2C]">Check-In</Link>
            <Link href="/manpower/earnings" className="hover:text-[#FF6B2C]">Earnings</Link>
            <Link href="/manpower/payouts" className="hover:text-[#FF6B2C]">Payouts</Link>
            <Link href="/manpower/work-history" className="hover:text-[#FF6B2C]">History</Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/manpower/notifications" className="relative p-2 rounded-xl bg-gray-100 hover:bg-gray-200">
              <Bell className="w-4 h-4 text-[#111111]" />
              {unread > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#FF6B2C] text-white text-[10px] font-bold flex items-center justify-center">{unread}</span>}
            </Link>
            <Link href="/manpower/support" className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200" title="Support">
              <LifeBuoy className="w-4 h-4 text-[#111111]" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign Out"
              className="p-2 rounded-xl bg-gray-100 hover:bg-red-50 hover:text-red-600 text-[#111111] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">{children}</main>
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 md:hidden z-30">
        <div className="grid grid-cols-5 h-16">
          {bottomNav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center text-[10px] font-bold ${active ? 'text-[#FF6B2C]' : 'text-gray-500'}`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

const OPS_NAV = [
  { href: '/operations/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/operations/clients', label: 'Clients', icon: Building2 },
  { href: '/operations/manpower', label: 'Manpower', icon: Users },
  { href: '/operations/verifications', label: 'Verifications', icon: ShieldCheck },
  { href: '/operations/events', label: 'Events', icon: CalendarDays },
  { href: '/operations/recruitment', label: 'Recruitment Centre', icon: UserCheck },
  { href: '/operations/applications', label: 'Applications', icon: FileText },
  { href: '/operations/shortlisting', label: 'Shortlisting', icon: BookmarkCheck },
  { href: '/operations/bookings', label: 'Bookings', icon: Briefcase },
  { href: '/operations/deployment', label: 'Deployment', icon: ClipboardCheck },
  { href: '/operations/attendance', label: 'Attendance', icon: ClipboardCheck },
  { href: '/operations/replacements', label: 'Replacements', icon: RefreshCw },
  { href: '/operations/support', label: 'Support Desk', icon: LifeBuoy },
  { href: '/operations/reports', label: 'Reports', icon: BarChart3 },
  { href: '/operations/profile', label: 'Profile', icon: User },
];

export function OperationsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  const sidebar = (
    <div className="flex flex-col h-full bg-[#111111] text-white w-64">
      <div className="p-4 border-b border-white/10">
        <Link href="/operations/dashboard"><CrewxLogo subtitle="OPS" dark /></Link>
      </div>
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {OPS_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${active ? 'bg-[#FF6B2C] text-white' : 'text-gray-300 hover:bg-white/10'}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-white/10 text-xs">
        <p className="font-bold text-white">Jagan Ops</p>
        <p className="text-[#FF6B2C]">Operations Manager · Financials Restricted</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA]">
      <DemoBanner />
      <div className="flex flex-1 min-h-0">
        <aside className="hidden lg:block shrink-0">{sidebar}</aside>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="relative z-10">{sidebar}</div>
            <div className="flex-1 bg-black/50" onClick={() => setOpen(false)} />
          </div>
        )}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 bg-white border-b border-gray-200 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-3">
              <button onClick={() => setOpen(!open)} className="lg:hidden p-1.5 rounded-lg border border-gray-200">
                {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
              <span className="text-sm font-bold text-[#111111]">CREWX Operations Portal</span>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-orange-50 text-[#FF6B2C] border border-orange-200">
              Commission Controls Isolated
            </span>
          </header>
          <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">{children}</main>
        </div>
      </div>
    </div>
  );
}

const ADMIN_NAV = [
  { href: '/admin/dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
  { href: '/admin/commission', label: 'Commission (10–40%)', icon: Percent },
  { href: '/admin/commission/history', label: 'Commission History', icon: History },
  { href: '/admin/finance', label: 'Finance Overview', icon: Landmark },
  { href: '/admin/payments', label: 'Client Payments', icon: CreditCard },
  { href: '/admin/payouts', label: 'Worker Payouts', icon: Wallet },
  { href: '/admin/refunds', label: 'Refunds', icon: RotateCcw },
  { href: '/admin/invoices', label: 'Invoices', icon: FileSpreadsheet },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/roles-permissions', label: 'Roles & Permissions', icon: ShieldCheck },
  { href: '/admin/clients', label: 'Clients', icon: Building2 },
  { href: '/admin/manpower', label: 'Manpower', icon: UserCheck },
  { href: '/admin/events', label: 'Events', icon: CalendarDays },
  { href: '/admin/categories', label: 'Categories', icon: Tags },
  { href: '/admin/recruitment', label: 'Recruitment', icon: ClipboardCheck },
  { href: '/admin/bookings', label: 'Bookings', icon: BookmarkCheck },
  { href: '/admin/subscriptions', label: 'Subscriptions', icon: CreditCard },
  { href: '/admin/advertisements', label: 'Advertisements', icon: Megaphone },
  { href: '/admin/support', label: 'Support', icon: LifeBuoy },
  { href: '/admin/reports', label: 'Reports & Exports', icon: BarChart3 },
  { href: '/admin/audit-logs', label: 'Audit Logs', icon: History },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  const sidebar = (
    <div className="flex flex-col h-full bg-[#111111] text-white w-64">
      <div className="p-4 border-b border-white/10">
        <Link href="/admin/dashboard"><CrewxLogo subtitle="ADMIN" dark /></Link>
      </div>
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${active ? 'bg-[#FF6B2C] text-white' : 'text-gray-300 hover:bg-white/10'}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-white/10 text-xs">
        <p className="font-bold text-white">Jagan Admin</p>
        <p className="text-[#FF6B2C]">Super Admin · Full Control Plane</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA]">
      <DemoBanner />
      <div className="flex flex-1 min-h-0">
        <aside className="hidden lg:block shrink-0">{sidebar}</aside>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="relative z-10">{sidebar}</div>
            <div className="flex-1 bg-black/50" onClick={() => setOpen(false)} />
          </div>
        )}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 bg-white border-b border-gray-200 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-3">
              <button onClick={() => setOpen(!open)} className="lg:hidden p-1.5 rounded-lg border border-gray-200">
                {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
              <span className="text-sm font-bold text-[#111111]">CREWX Executive Admin Control Centre</span>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#111111] text-white">
              Commission Policy: 10%–40%
            </span>
          </header>
          <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">{children}</main>
        </div>
      </div>
    </div>
  );
}
