// frontend/app/signup-success/page.tsx
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle2, Mail } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function SuccessContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || 'your email';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full shadow-lg border-slate-200">
        <CardContent className="p-8 text-center space-y-6">
          {/* Animated Checkmark */}
          <div className="mx-auto w-20 h-20 bg-green-100 rounded-full flex items-center justify-center animate-bounce">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-900">Account Created!</h1>
            <p className="text-slate-600 text-sm">
              We sent a verification link to <strong>{email}</strong>.
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-left">
            <div className="flex gap-3">
              <Mail className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-900">Important: Check your Spam folder</p>
                <p className="text-xs text-amber-700 mt-1">
                  If you don't see the email in your inbox, please check your spam/junk folder. To ensure you receive future updates, please mark the email as <strong>"Not Spam"</strong>.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 space-y-3">
            <Link href="/login" className="block">
              <Button className="w-full">Go to Login</Button>
            </Link>
            <p className="text-xs text-slate-500">
              Didn't receive the email? Check your spam folder or{' '}
              <Link href="/signup" className="text-blue-600 hover:underline">
                try again
              </Link>.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SignupSuccessPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SuccessContent />
    </Suspense>
  );
}