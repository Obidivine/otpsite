// frontend/app/dashboard/session/[phoneNumber]/page.tsx
'use client';

import { Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Header } from '@/components/Header';
import { CountdownTimer } from '@/components/CountdownTimer';
import { OtpDisplay } from '@/components/OtpDisplay';
import { useSession, useCancelSession } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Copy, Check, AlertCircle, Star } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api'; 

export default function SessionPage() {
  return (
    <ProtectedRoute>
      <Suspense
        fallback={
          <Card>
            <CardContent className="p-8 text-center text-slate-500">
              Loading session...
            </CardContent>
          </Card>
        }
      >
        <SessionLoader />
      </Suspense>
    </ProtectedRoute>
  );
}

function SessionLoader() {
  const params = useParams();
  const raw = (params?.phoneNumber as string) || '';

  const decoded = decodeURIComponent(raw).trim();
  const phoneNumber = decoded.startsWith('+')
    ? decoded
    : `+${decoded.replace(/^\s+/, '')}`;

  return <SessionContent phoneNumber={phoneNumber} />;
}

function SessionContent({ phoneNumber }: { phoneNumber: string }) {
  const router = useRouter();
  const { data: session, isLoading, error } = useSession(phoneNumber);
  const cancelMutation = useCancelSession();
  
  const lastOtpCode = useRef<string | null>(null);
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [canCancel, setCanCancel] = useState(false);
  const [hasRated, setHasRated] = useState(false);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  useEffect(() => {
    if (session?.otp?.code && session.otp.code !== lastOtpCode.current) {
      lastOtpCode.current = session.otp.code;
      toast.success('Verification code received!', {
        description: `Code: ${session.otp.code}`,
        duration: 10000,
      });
    }
  }, [session?.otp?.code]);

  // The 3-Minute Timer Logic
  useEffect(() => {
    if (!session || session.status !== 'ACTIVE') return;

    const createdTime = new Date(session.createdAt).getTime();
    const threeMinutes = 3 * 60 * 1000;
    const timeElapsed = Date.now() - createdTime;
    const timeRemaining = threeMinutes - timeElapsed;

    if (timeRemaining <= 0) {
      setCanCancel(true);
    } else {
      const timer = setTimeout(() => {
        setCanCancel(true);
      }, timeRemaining);
      return () => clearTimeout(timer);
    }
  }, [session]);

  async function copyPhoneNumber() {
    try {
      await navigator.clipboard.writeText(phoneNumber);
      setCopiedNumber(true);
      setTimeout(() => setCopiedNumber(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  }

    async function handleRate(rating: number) {
    setIsSubmittingRating(true);
    try {
      await api.post(`/api/v1/sessions/${encodeURIComponent(phoneNumber)}/rate`, { rating });
      toast.success('Thank you for your feedback! 🌟');
      setHasRated(true);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to submit rating.');
    } finally {
      setIsSubmittingRating(false);
    }
  }

  async function handleCancel() {
    try {
      await cancelMutation.mutateAsync(phoneNumber);
      toast.success('Session cancelled. Your refund is processing.');
      router.push('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to cancel session.');
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-6 w-16" />
        </div>
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    );
  }

  if (error || !session) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto" />
          <p className="text-slate-700">Session not found or expired.</p>
          <p className="text-xs text-slate-400 font-mono">
            Looked up: {phoneNumber}
          </p>
          <Link href="/dashboard/rent">
            <Button>Rent a New Number</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const isCompleted = session.status === 'COMPLETED';
  const isExpired =
    session.status === 'EXPIRED' ||
    (session.status === 'ACTIVE' && session.expiresAt <= Date.now());
  const isActive = session.status === 'ACTIVE' && session.expiresAt > Date.now();
  const hasOtp = !!session.otp?.code;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-bold">
          {isCompleted ? 'OTP Received' : isExpired ? 'Session Expired' : 'Waiting for OTP'}
        </h1>
        {isActive && <CountdownTimer expiresAt={session.expiresAt} />}
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="text-xs text-slate-500 mb-2 uppercase tracking-wide">
            Your temporary number
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="font-mono text-2xl font-semibold">
              {phoneNumber}
            </div>
            <Button variant="outline" size="sm" onClick={copyPhoneNumber}>
              {copiedNumber ? (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy
                </>
              )}
            </Button>
          </div>
          <div className="text-xs text-slate-500 mt-3">
            Service:{' '}
            <span className="capitalize font-medium">{session.service}</span> ·
            Cost: ₦{(session.costCents / 100).toLocaleString('en-NG')}
          </div>
        </CardContent>
      </Card>

      {hasOtp && session.otp && (
        <OtpDisplay
          code={session.otp.code}
          sender={session.otp.sender}
          rawText={session.otp.rawText}
          receivedAt={session.otp.receivedAt}
        />
      )}

      {/* ADD THIS RATING WIDGET */}
      {hasOtp && !hasRated && (
        <Card className="bg-slate-900 border-slate-800 shadow-none mt-4 text-center">
          <CardContent className="p-6">
            <h3 className="text-white font-semibold mb-1">How was your experience?</h3>
            <p className="text-slate-400 text-sm mb-4">Your feedback helps us improve OTP360.</p>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  disabled={isSubmittingRating}
                  onClick={() => handleRate(star)}
                  className="p-1 hover:scale-125 transition-transform text-slate-600 hover:text-yellow-400 disabled:opacity-50"
                >
                  <Star className="h-8 w-8" />
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {hasRated && (
        <div className="text-center mt-4 text-sm text-green-500">
          ✅ Thanks for rating OTP360!
        </div>
      )}
      
      {/* THE CANCEL BUTTON SECTION */}
      {isActive && (
        <Card className="border-slate-200">
          <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-4">
            <p className="text-sm text-slate-600">
              Changed your mind? You can cancel this session after 3 minutes to get a refund.
            </p>
            <Button 
              variant={canCancel ? "default" : "secondary"}
              disabled={!canCancel || cancelMutation.isPending}
              onClick={handleCancel}
              className="w-full sm:w-auto"
            >
              {cancelMutation.isPending 
                ? 'Cancelling...' 
                : canCancel 
                  ? 'Cancel Session & Refund' 
                  : 'Wait 3 mins to Cancel'}
            </Button>
          </CardContent>
        </Card>
      )}

      {isActive && !hasOtp && (
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <div className="flex items-center justify-center gap-2 text-slate-600">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce"></span>
              </div>
              <span className="font-medium">Waiting for SMS...</span>
            </div>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Enter your temporary number on{' '}
              <span className="capitalize font-medium">{session.service}</span>.
              The verification code will appear here automatically.
            </p>
            <p className="text-xs text-slate-400">
              Checking for new messages every 3 seconds
            </p>
          </CardContent>
        </Card>
      )}

      {isExpired && !hasOtp && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-6 text-center space-y-3">
            <AlertCircle className="h-8 w-8 text-amber-600 mx-auto" />
            <p className="font-medium text-amber-900">Session expired</p>
            <p className="text-sm text-amber-800">
  No code was received in time. Your ₦
  {(session.costCents / 100).toLocaleString('en-NG')} has been refunded.
</p>
            <Link href="/dashboard/rent">
              <Button variant="outline" className="mt-2">
                Rent Another Number
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="text-center">
        <Link
          href="/dashboard"
          className="text-sm text-slate-500 hover:text-slate-700"
        >
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
