import { PublicShell } from '@/components/shells';

export default function AboutPage() {
  return (
    <PublicShell>
      <div className="max-w-4xl mx-auto px-4 py-14 space-y-6">
        <h1 className="text-3xl font-black text-[#111111]">About CREWX</h1>
        <p className="text-gray-600 leading-relaxed">
          CREWX is India&apos;s independent event workforce marketplace — built to eliminate opaque recruitment broker chains and give both event organisers and freelance event crew full transparency.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-5"><p className="text-2xl font-black text-[#FF6B2C]">0%</p><p className="text-xs font-bold text-gray-600 mt-1">Hidden deductions from worker pay</p></div>
          <div className="bg-white rounded-2xl border border-gray-200 p-5"><p className="text-2xl font-black text-[#111111]">10%–40%</p><p className="text-xs font-bold text-gray-600 mt-1">Transparent admin-controlled client fee</p></div>
          <div className="bg-white rounded-2xl border border-gray-200 p-5"><p className="text-2xl font-black text-[#16A34A]">Chennai</p><p className="text-xs font-bold text-gray-600 mt-1">Launch hub · Bengaluru next</p></div>
        </div>
      </div>
    </PublicShell>
  );
}
