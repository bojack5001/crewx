import { EVENT_CATEGORIES, MANPOWER_ROLES } from '@/lib/demo-data';

export default function AdminCategoriesPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">Event Categories (16) & Manpower Roles (20)</h1>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{EVENT_CATEGORIES.map((c) => (<div key={c.slug} className="bg-white rounded-xl border border-gray-200 p-3 text-sm font-bold">{c.name}</div>))}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">{MANPOWER_ROLES.map((r) => (<div key={r} className="bg-white rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold">{r}</div>))}</div>
    </div>
  );
}
