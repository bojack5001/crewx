import { Suspense } from 'react';
import { UnifiedAuthPage } from '@/components/UnifiedAuthPage';

export default function ManpowerAuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F8FA]" />}>
      <UnifiedAuthPage portal="manpower" />
    </Suspense>
  );
}
