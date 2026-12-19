'use client';

import { useState } from 'react';
import { PublicShell } from '@/components/shells';

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  return (
    <PublicShell>
      <div className="max-w-2xl mx-auto px-4 py-14">
        <h1 className="text-3xl font-black text-[#111111]">Contact CREWX</h1>
        <p className="text-sm text-gray-600 mt-1">Chennai Pilot HQ · support@crewx.in</p>
        {sent ? (
          <div className="mt-6 p-6 rounded-2xl bg-green-50 border border-green-200 text-sm font-semibold text-green-800">
            Thank you! Our Chennai operations desk received your message.
          </div>
        ) : (
          <form
            onSubmit={(e) => { e.preventDefault(); setSent(true); }}
            className="mt-6 bg-white rounded-2xl border border-gray-200 p-6 space-y-4"
          >
            <input required placeholder="Your Name" className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
            <input required type="email" placeholder="Work Email" className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
            <textarea required rows={4} placeholder="Tell us about your event or crew enquiry..." className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm" />
            <button type="submit" className="w-full py-3 rounded-xl bg-[#FF6B2C] text-white font-bold text-sm">Send Message</button>
          </form>
        )}
      </div>
    </PublicShell>
  );
}
