// frontend/app/signup/page.tsx
'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { postWithRetry } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Loading...</div>}>
      <SignupForm />
    </Suspense>
  );
}

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refCode = searchParams.get('ref');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [walletCurrency, setWalletCurrency] = useState<'NGN' | 'USD' | 'EUR'>('NGN');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      return setError('Passwords do not match.');
    }
    if (password.length < 6) {
      return setError('Password must be at least 6 characters long.');
    }

    setLoading(true);

    try {
      await postWithRetry('/api/v1/auth/signup', {
        email,
        password,
        phoneNumber,
        referralCode: refCode,
        walletCurrency,
      });

      toast.success('Account created!', {
        description:
          'Please check your email inbox (or spam folder) for your 6-digit verification code.',
        duration: 8000,
      });

      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (err: any) {
      const isTimeout =
        err.code === 'ECONNABORTED' || /timeout/i.test(err.message || '');

      const message = isTimeout
        ? 'Connection timed out. Please check your network and try again.'
        : err.response?.data?.error ||
          err.message ||
          'Something went wrong. Please try again.';

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-slate-800 bg-slate-900">
        <CardHeader>
          <CardTitle className="text-2xl text-white">Create your account</CardTitle>
          <CardDescription className="text-slate-400">
            Get foreign phone numbers for OTP verification
          </CardDescription>
        </CardHeader>
        <CardContent>
          {refCode && (
            <div className="mb-4 p-3 bg-green-950/50 border border-green-900 rounded-lg text-green-400 text-sm text-center">
              🎉 You were referred! Sign up and make your first purchase to unlock your friend's ₦1,000 bonus.
            </div>
          )}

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
              <Label htmlFor="password" className="text-slate-300">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-slate-300">Re-enter Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phoneNumber" className="text-slate-300">
                Phone Number <span className="text-slate-500 text-xs">(Optional)</span>
              </Label>
              <Input
                id="phoneNumber"
                type="tel"
                placeholder="+234 801 234 5678"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white placeholder:text-slate-600"
              />
              <p className="text-xs text-slate-500">
                for faster support and important updates through SMS & Whatsapp.
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-300">Wallet Currency</Label>
              <div className="grid grid-cols-3 gap-2">
                {(['NGN', 'USD', 'EUR'] as const).map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => setWalletCurrency(cur)}
                    className={`rounded-md border py-2 text-sm font-medium transition-colors ${
                      walletCurrency === cur
                        ? 'border-blue-500 bg-blue-600/20 text-blue-400'
                        : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {cur === 'NGN' ? '₦ NGN' : cur === 'USD' ? '$ USD' : '€ EUR'}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500">
                Your wallet and all purchases will be in this currency. You can change it later in Settings.
              </p>
            </div>

            {error && (
              <div className="text-sm text-red-400 bg-red-950/50 border border-red-900 rounded-md p-3">
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Create account'}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-400">
            Already have an account?{' '}
            <Link href="/login" className="text-blue-500 hover:text-blue-400 hover:underline">
              Sign in
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}