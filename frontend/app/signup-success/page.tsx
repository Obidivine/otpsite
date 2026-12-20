// frontend/app/signup-success/page.tsx
'use client';

import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export default function SignupSuccessPage() {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <Card className="max-w-md w-full shadow-2xl border-slate-800 bg-slate-900">
        <CardContent className="p-8 space-y-6 text-center">
          <div className="mx-auto w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mb-4">
            <CheckCircle2 className="h-10 w-10 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-white">You're all set! 🎉</h1>
          <p className="text-slate-400 text-sm">
            Your email is verified and your account is ready.
          </p>
          <div className="pt-4 border-t border-slate-800">
            <Link href="/dashboard">
              <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors">
               Log in with your details
              </button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
