'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';

function VerifyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const [status, setStatus] = useState('Verifying...');

  useEffect(() => {
    if (!token) {
      setStatus('No token provided.');
      return;
    }

    api.post('/api/v1/auth/verify-email', { token })
      .then(() => {
        setStatus('Email verified successfully! Redirecting to login...');
        setTimeout(() => router.push('/login'), 3000);
      })
      .catch((err) => {
        setStatus(err.response?.data?.error || 'Verification failed. The link may be expired.');
      });
  }, [token, router]);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <Card className="bg-slate-900 border-slate-800 max-w-md w-full">
        <CardContent className="p-8 text-center">
          <h2 className="text-white text-2xl font-bold mb-4">{status}</h2>
        </CardContent>
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="text-white text-center p-8">Loading...</div>}>
      <VerifyContent />
    </Suspense>
  );
}