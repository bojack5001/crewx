'use client';

import React, { use, useState } from 'react';
import { formatInr } from '@crewx/business-logic';
import { useCrewx } from '@/lib/crewx-context';
import { StatusBadge } from '@/components/ui';

export default function ManpowerBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { db, checkInBooking, checkOutBooking } = useCrewx();
  const [otp, setOtp] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const b = db.bookings.find((x) => x.id === id);
  if (!b) return <div className="p-6 bg-white rounded-2xl">Booking not found.</div>;
  const ev = db.events.find((e) => e.id === b.eventId);

  return (
    <div className="max-w-xl bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
      <div className="flex justify-between"><h1 className="text-xl font-black">{b.bookingCode}</h1><StatusBadge status={b.attendanceStatus} /></div>
      <p className="text-sm font-bold">{ev?.title} ({ev?.eventDate})</p>
      <p className="text-xs text-gray-600">Report: {b.reportingLocation} at {b.reportingTime} · Coordinator: {b.coordinatorName} ({b.coordinatorPhone})</p>
      <p className="text-sm font-black text-[#16A34A]">Agreed Payout: {formatInr(b.agreedPayout)}</p>
      {msg && <p className="text-xs font-bold text-[#FF6B2C]">{msg}</p>}
      {b.status === 'confirmed' && (
        <div className="space-y-2 pt-2">
          <p className="text-xs text-gray-500">Demo Check-In OTP: <strong className="font-mono">{b.checkInOtp}</strong></p>
          <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="Enter 6-digit OTP" className="w-full px-4 py-2 rounded-xl border border-gray-300 text-sm" />
          <button onClick={() => setMsg(checkInBooking(b.id, otp).message)} className="w-full py-2.5 rounded-xl bg-[#FF6B2C] text-white text-xs font-bold">Check In (Demo OTP)</button>
        </div>
      )}
      {b.status === 'checked_in' && (
        <button onClick={() => { checkOutBooking(b.id); setMsg('Checked out!'); }} className="w-full py-2.5 rounded-xl bg-[#111111] text-white text-xs font-bold">Check Out (Complete Shift)</button>
      )}
    </div>
  );
}
