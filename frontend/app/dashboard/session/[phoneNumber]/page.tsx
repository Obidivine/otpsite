// frontend/app/dashboard/session/[phoneNumber]/page.tsx
'use client';

import { Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { CountdownTimer } from '@/components/CountdownTimer';
import { OtpDisplay } from '@/components/OtpDisplay';
import { useSession, useCancelSession } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Copy, Check, AlertCircle, Star, ChevronDown, HelpCircle, X } from 'lucide-react';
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
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-8 text-center text-slate-400">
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
  const [isTipsOpen, setIsTipsOpen] = useState(false);
  
  // Rating State
  const [hasRated, setHasRated] = useState(false);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);

  useEffect(() => {
    if (session?.otp?.code && session.otp.code !== lastOtpCode.current) {
      lastOtpCode.current = session.otp.code;
      toast.success('Verification code received!', {
        description: `Code: ${session.otp.code}`,
        duration: 10000,
      });
    }
  }, [session?.otp?.code]);

  // Set hasRated from backend data to prevent repeat popups
  useEffect(() => {
    if (session?.hasRated) {
      setHasRated(true);
    }
  }, [session?.hasRated]);

  // Trigger the rating popup when the session completes and hasn't been rated
  useEffect(() => {
    if (session?.status === 'COMPLETED' && !session.hasRated && !hasRated) {
      // Small delay so they can see the OTP first
      const timer = setTimeout(() => setIsRatingModalOpen(true), 1500);
      return () => clearTimeout(timer);
    }
  }, [session?.status, session?.hasRated, hasRated]);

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
      setIsRatingModalOpen(false);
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
      <div className="space-y-6 max-w-3xl mx-auto">
        <Skeleton className="h-8 w-48 bg-slate-800" />
        <Skeleton className="h-32 rounded-xl bg-slate-800" />
        <Skeleton className="h-40 rounded-xl bg-slate-800" />
      </div>
    );
  }

  if (error || !session) {
    return (
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="p-8 text-center space-y-4">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto" />
          <p className="text-slate-300">Session not found or expired.</p>
          <p className="text-xs text-slate-500 font-mono">
            Looked up: {phoneNumber}
          </p>
          <Link href="/dashboard/rent">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">Rent a New Number</Button>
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
    <div className="space-y-6 max-w-3xl mx-auto">
      
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-bold text-white">
          {isCompleted ? 'OTP Received' : isExpired ? 'Session Expired' : 'Waiting for OTP'}
        </h1>
        {isActive && <CountdownTimer expiresAt={session.expiresAt} />}
      </div>

      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="p-6">
          <div className="text-xs text-slate-500 mb-2 uppercase tracking-wide">
            Your temporary number
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="font-mono text-2xl font-semibold text-white">
              {phoneNumber}
            </div>
            <Button variant="outline" size="sm" onClick={copyPhoneNumber} className="border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white">
              {copiedNumber ? (
                <><Check className="h-4 w-4 mr-2 text-green-500" /> Copied</>
              ) : (
                <><Copy className="h-4 w-4 mr-2" /> Copy</>
              )}
            </Button>
          </div>
          <div className="text-xs text-slate-400 mt-3">
            Service: <span className="capitalize font-medium text-slate-200">{session.service}</span> · Cost: ₦{(session.costCents / 100).toLocaleString('en-NG')}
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

      {/* MERGED SESSION ACTIONS CARD */}
      {isActive && !hasOtp && (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-6">
            
            {/* Waiting for SMS Status */}
            <div className="text-center space-y-3 mb-6">
              <div className="flex items-center justify-center gap-2 text-slate-300">
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.3s]"></span>
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.15s]"></span>
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce"></span>
                </div>
                <span className="font-medium">Waiting for SMS...</span>
              </div>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Enter your temporary number on <span className="capitalize font-medium text-white">{session.service}</span>. The code will appear here automatically.
              </p>
            </div>

            {/* Cancel Button */}
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 text-center space-y-3 mb-4">
              <p className="text-sm text-slate-400">
                Changed your mind? You can cancel this session after 3 minutes to get a refund.
              </p>
              <Button 
                variant={canCancel ? "default" : "secondary"}
                disabled={!canCancel || cancelMutation.isPending}
                onClick={handleCancel}
                className={`w-full sm:w-auto ${canCancel ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-slate-800 text-slate-500'}`}
              >
                {cancelMutation.isPending ? 'Cancelling...' : canCancel ? 'Cancel Session & Refund' : 'Wait 3 mins to Cancel'}
              </Button>
            </div>

            {/* Foldable Tips */}
            <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
              <button 
                onClick={() => setIsTipsOpen(!isTipsOpen)}
                className="w-full flex items-center justify-between p-4 text-left hover:bg-slate-900 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg">💡</span>
                  <span className="font-semibold text-slate-200 text-sm">OTP Not Arriving? Read this.</span>
                </div>
                <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isTipsOpen ? 'rotate-180' : ''}`} />
              </button>

              {isTipsOpen && (
                <div className="px-4 pb-4 pt-0 border-t border-slate-800 text-sm space-y-4">
                  <div className="flex gap-3 mt-4">
                    <AlertCircle className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-white">1. Check your VPN</p>
                      <p className="text-slate-400 text-xs mt-1">You MUST use a VPN set to the exact country of the number.</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <AlertCircle className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-white">2. Update your app</p>
                      <p className="text-slate-400 text-xs mt-1">Ensure the app is updated. Try standard WhatsApp instead of Business.</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <AlertCircle className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-white">3. Try a different platform</p>
                      <p className="text-slate-400 text-xs mt-1">Some platforms block virtual numbers. If it fails, you will be refunded.</p>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-800 mt-2">
                    <Link href="/dashboard/help">
                      <Button variant="outline" className="w-full border-blue-900 text-blue-400 hover:bg-blue-950 hover:text-blue-300">
                        <HelpCircle className="h-4 w-4 mr-2" /> Visit Help Center
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>

          </CardContent>
        </Card>
      )}

      {isExpired && !hasOtp && (
        <Card className="border-amber-900/50 bg-amber-950/30">
          <CardContent className="p-6 text-center space-y-3">
            <AlertCircle className="h-8 w-8 text-amber-500 mx-auto" />
            <p className="font-medium text-amber-400">Session expired</p>
            <p className="text-sm text-amber-200/70">
              No code was received in time. Your ₦{(session.costCents / 100).toLocaleString('en-NG')} has been refunded.
            </p>
            <Link href="/dashboard/rent">
              <Button variant="outline" className="mt-2 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white">
                Rent Another Number
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="text-center">
        <Link href="/dashboard" className="text-sm text-slate-500 hover:text-slate-300 transition-colors">
          ← Back to Dashboard
        </Link>
      </div>

      {/* RATING POPUP MODAL */}
      <Dialog open={isRatingModalOpen} onOpenChange={setIsRatingModalOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white sm:max-w-md text-center">
          
          {/* Custom X button on top right */}
          <button 
            onClick={() => setIsRatingModalOpen(false)} 
            className="absolute right-4 top-4 text-slate-500 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mx-auto w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center mb-4">
            <Star className="h-8 w-8 text-yellow-500 fill-current" />
          </div>
          
          <DialogTitle className="text-xl font-bold">Code Delivered! 🎉</DialogTitle>
          <DialogDescription className="text-slate-400 mb-6">
            How was your experience with OTP360? Your feedback helps us improve.
          </DialogDescription>

          <div className="flex justify-center gap-2 mb-6">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                disabled={isSubmittingRating}
                onClick={() => handleRate(star)}
                className="p-2 hover:scale-125 transition-transform text-slate-600 hover:text-yellow-400 disabled:opacity-50"
              >
                <Star className="h-10 w-10" />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
