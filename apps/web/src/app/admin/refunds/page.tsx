'use client';

export default function AdminRefundsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">Refund Management</h1>
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
        No pending refund requests right now. Refunds initiated via client cancellation policy appear here.
      </div>
    </div>
  );
}
