// frontend/app/login/page.tsx
'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Verification modal state
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [sendingCode, setSendingCode] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data } = await api.post('/api/v1/auth/login', { email, password });
      setAuth(data.token, data.user);
      toast.success('Welcome back!');

      const redirectUrl = searchParams?.get('redirect');
      if (redirectUrl) {
        router.push(redirectUrl);
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      const resData = err.response?.data;

      // Unverified account → show the verification modal instead of a red error
      if (resData?.needsVerification) {
        setPendingEmail(email);
        setShowVerifyModal(true);
        setLoading(false);
        return;
      }

      const message = resData?.error || err.message || 'Invalid email or password.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSendCode() {
    setSendingCode(true);
    try {
      await api.post('/api/v1/auth/resend-verification', { email: pendingEmail });
      toast.success('Verification code sent! Check your inbox.');
      router.push(
        `/verify-email?email=${encodeURIComponent(pendingEmail)}&from=login`
      );
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Could not send verification code.');
      setSendingCode(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-slate-800 bg-slate-900">
        <CardHeader>
          <CardTitle className="text-2xl text-white">Welcome back</CardTitle>
          <CardDescription className="text-slate-400">
            Sign in to your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">

            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-300">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white placeholder:text-slate-600"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-slate-300">Password</Label>
                <Link href="/forgot-password" className="text-sm text-blue-500 hover:text-blue-400 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white"
              />
            </div>

            {error && (
              <div className="text-sm text-red-400 bg-red-950/50 border border-red-900 rounded-md p-3">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-400">
            Don't have an account?{' '}
            <Link href="/signup" className="text-blue-500 hover:text-blue-400 hover:underline font-medium">
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* ==========================================
          VERIFY ACCOUNT MODAL (unverified users)
         ========================================== */}
      {showVerifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md border-slate-800 bg-slate-900 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-2xl text-white">Verify Your Account</CardTitle>
              <CardDescription className="text-slate-400">
                Recent security updates require all users to verify their email.
                To stay on the safe side, verify your account today.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-md border border-blue-900/50 bg-blue-950/40 p-3 text-sm text-blue-200">
                We'll send a fresh 6-digit code to{' '}
                <strong className="text-white">{pendingEmail}</strong>.
              </div>

              <Button
                onClick={handleSendCode}
                disabled={sendingCode}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              >
                {sendingCode ? 'Sending code...' : 'Send Code & Verify'}
              </Button>

              <button
                type="button"
                onClick={() => setShowVerifyModal(false)}
                className="w-full text-center text-sm text-slate-500 hover:text-slate-300"
              >
                Maybe later
              </button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}