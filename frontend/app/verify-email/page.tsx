// frontend/app/verify-email/page.tsx
'use client';

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

function VerifyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);

  const initialEmail = searchParams.get('email') || '';

  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [verified, setVerified] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data } = await api.post('/api/v1/auth/verify-email', { email, code });

      // Auto-login: store JWT + user in auth store
      if (data.token && data.user) {
        setAuth(data.token, data.user);
      }

      setVerified(true);
      toast.success('Email successfully verified!');

      // Redirect straight to dashboard
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to verify email.');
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

  // Full-screen success pop-up
  if (verified) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-slate-900 border-slate-800 shadow-2xl">
          <CardContent className="p-8 text-center space-y-5">
            <div className="mx-auto w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center">
              <CheckCircle2 className="h-10 w-10 text-green-500" />
            </div>
            <h1 className="text-2xl font-bold text-white">Email Successfully Verified!</h1>
            <p className="text-sm text-slate-400">
              Taking you to your dashboard...
            </p>
          </CardContent>
        </Card>
      </div>
    );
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