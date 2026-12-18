// frontend/app/verify-email/page.tsx
'use client';

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

function VerifyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialEmail = searchParams.get('email') || '';

  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);

    try {
      await api.post('/api/v1/auth/verify-email', { email, code });
      toast.success('Email verified successfully! Redirecting to login...');
      setTimeout(() => router.push('/login'), 2000);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to verify email.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResend() {
    if (!email) return toast.error('Please enter your email first.');
    setIsResending(true);
    try {
      await api.post('/api/v1/auth/resend-verification', { email });
      toast.success('A new code has been sent to your email.');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to resend code.');
    } finally {
      setIsResending(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-slate-900 border-slate-800 shadow-2xl">
        <CardHeader>
          <CardTitle className="text-2xl text-white">Verify Your Email</CardTitle>
          <CardDescription className="text-slate-400">
            Enter the 6-digit code we sent to your email.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Email</Label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="bg-slate-950 border-slate-700 text-white"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-slate-300">6-Digit Code</Label>
              <Input
                type="text"
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="123456"
                className="bg-slate-950 border-slate-700 text-white text-center text-2xl tracking-widest font-mono"
              />
            </div>

            <Button type="submit" disabled={isLoading || code.length < 6} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold">
              {isLoading ? 'Verifying...' : 'Verify Email'}
            </Button>

            <div className="text-center text-sm text-slate-400 pt-2">
              Didn't receive a code?{' '}
              <button type="button" onClick={handleResend} disabled={isResending} className="text-blue-500 hover:underline">
                {isResending ? 'Sending...' : 'Resend Code'}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Loading...</div>}>
      <VerifyContent />
    </Suspense>
  );
}