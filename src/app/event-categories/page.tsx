import { PublicShell } from '@/components/shells';
import { EVENT_CATEGORIES, MANPOWER_ROLES } from '@/lib/demo-data';

export default function EventCategoriesPage() {
  return (
    <PublicShell>
      <div className="max-w-5xl mx-auto px-4 py-14 space-y-8">
        <div>
          <h1 className="text-3xl font-black text-[#111111]">Event Categories & Manpower Roles</h1>
          <p className="text-sm text-gray-600 mt-1">All 16 supported event categories and 20 approved event staffing roles.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {EVENT_CATEGORIES.map((c) => (
            <div key={c.slug} className="bg-white rounded-xl border border-gray-200 p-4 font-bold text-sm text-[#111111]">{c.name}</div>
          ))}
        </div>
        <div>
          <h2 className="text-xl font-black text-[#111111] mb-3">Approved Manpower Roles</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {MANPOWER_ROLES.map((r) => (
              <div key={r} className="bg-white rounded-xl border border-gray-200 px-4 py-3 text-xs font-semibold text-gray-800">{r}</div>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-3">Note: Security and regulated services are only enabled after applicable licensing and legal requirements are verified.</p>
        </div>
      </div>
    </PublicShell>
  );
}
