import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-200 p-8 text-center shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-[#FF6B2C] text-white font-black text-2xl flex items-center justify-center mx-auto mb-4">
          C
        </div>
        <h1 className="text-2xl font-black text-[#111111]">Page Not Found</h1>
        <p className="text-sm text-gray-500 mt-2">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/"
            className="px-4 py-2.5 rounded-xl bg-[#111111] text-white text-xs font-bold hover:bg-black/90"
          >
            Back to Home
          </Link>
          <Link
            href="/client/auth"
            className="px-4 py-2.5 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold hover:bg-[#E85A1E]"
          >
            Client Login
          </Link>
          <Link
            href="/manpower/auth"
            className="px-4 py-2.5 rounded-xl border border-gray-300 text-[#111111] text-xs font-bold hover:bg-gray-50"
          >
            Manpower Login
          </Link>
        </div>
      </div>
    </div>
  );
}
