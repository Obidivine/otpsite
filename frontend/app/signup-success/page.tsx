// frontend/app/signup-success/page.tsx
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle2, Mail, MousePointerClick, LogIn, ShieldCheck } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function SuccessContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || 'your email';

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <Card className="max-w-md w-full shadow-2xl border-slate-800 bg-slate-900">
        <CardContent className="p-8 space-y-6">
          
          {/* Animated Checkmark */}
          <div className="text-center">
            <div className="mx-auto w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="h-10 w-10 text-green-500" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Account Created!</h1>
            <p className="text-slate-400 text-sm">
              We sent a verification link to <strong className="text-white">{email}</strong>.
            </p>
          </div>

          {/* Step-by-Step Instructions */}
          <div className="space-y-4 pt-2">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">What happens next?</h2>
            
            <div className="flex gap-3">
              <div className="shrink-0 mt-0.5">
                <Mail className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-slate-300 font-medium">1. Check your inbox</p>
                <p className="text-xs text-slate-500">Open the email you just provided to us.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="shrink-0 mt-0.5">
                <MousePointerClick className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-slate-300 font-medium">2. Click the verification link</p>
                <p className="text-xs text-slate-500">You will be redirected to the OTP360 login page.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="shrink-0 mt-0.5">
                <LogIn className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-slate-300 font-medium">3. Log in to your account</p>
                <p className="text-xs text-slate-500">Simply sign in with your email and password.</p>
              </div>
            </div>
          </div>

          {/* Spam Warning Box */}
          <div className="bg-amber-950/50 border border-amber-900/50 rounded-lg p-4 mt-2">
            <div className="flex gap-3">
              <ShieldCheck className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-500">Important: Check your Spam folder</p>
                <p className="text-xs text-amber-200/70 mt-1">
                  If you don't see the email in your inbox, check your spam/junk folder. Please mark the email as <strong>"Not Spam"</strong> to ensure you receive future updates.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 space-y-3 border-t border-slate-800">
            <p className="text-xs text-center text-slate-500">
              Email verification is a <strong>one-time process</strong>. Once verified, you won't have to do this again.
            </p>
            <Link href="/login" className="block">
              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold">
                Go to Login
              </Button>
            </Link>
          </div>

        </CardContent>
      </Card>
    </div>
  );
}

export default function SignupSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Loading...</div>}>
      <SuccessContent />
    </Suspense>
  );
}