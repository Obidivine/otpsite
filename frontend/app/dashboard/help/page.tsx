// frontend/app/dashboard/help/page.tsx
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardHelpRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/help');
  }, [router]);
  return (
    <div className="min-h-[40vh] flex items-center justify-center text-slate-400">
      Redirecting to Help Center...
    </div>
  );
}