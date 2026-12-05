// frontend/app/dashboard/refer/page.tsx
'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuthStore } from '@/lib/store';
import { useReferralStats } from '@/lib/queries';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Gift, Copy, Check, Share2, Landmark, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';

export default function ReferPage() {
  const user = useAuthStore((s) => s.user);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);
  const [copied, setCopied] = useState(false);
  
  const { data: stats, isLoading: statsLoading } = useReferralStats();

  const referralCode = user?.referralCode;
  const referralLink = referralCode ? `https://otp360.store/signup?ref=${referralCode}` : '';
  
  const referralCount = stats?.referralCount || 0;
  const targetReferrals = 5;
  const progressPercentage = Math.min((referralCount / targetReferrals) * 100, 100);

  const copyToClipboard = () => {
    if (!referralLink) return;
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success('Referral link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const shareOnWhatsApp = () => {
    if (!referralLink) return;
    const text = `Hey! Use OTP360 to get foreign numbers for OTP verification. Sign up with my link and we both win: ${referralLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <ProtectedRoute>
      <div className="max-w-3xl mx-auto space-y-6 pb-12">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Refer & Earn</h1>
          <p className="text-slate-400">Invite your friends and earn ₦1,000 for every friend who makes their first purchase!</p>
        </div>

        {/* THE PAYOUT SELLING POINT & PROGRESS BAR */}
        <div className="bg-green-950/50 border border-green-900 rounded-xl p-5 shadow-sm">
          <div className="flex items-start gap-3 mb-4">
            <Landmark className="h-6 w-6 text-green-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-green-400">💸 Instant Bank Payouts Available!</h3>
              <p className="text-sm text-green-200/70 mt-1">
                Once your referral earnings reach <strong>₦5,000</strong> (5 successful referrals), you can request a manual withdrawal directly to your Opay, Palmpay, or Bank account via WhatsApp support.
              </p>
            </div>
          </div>
          
          {/* PROGRESS BAR */}
          <div className="bg-slate-950/50 p-4 rounded-lg border border-green-900/30">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-300 font-medium">Referral Progress</span>
              {statsLoading ? (
                <Skeleton className="h-5 w-12 bg-slate-800" />
              ) : (
                <span className="font-bold text-white">{referralCount} / {targetReferrals}</span>
              )}
            </div>
            <div className="w-full bg-slate-800 rounded-full h-3">
              {statsLoading ? (
                <div className="bg-slate-700 h-3 rounded-full animate-pulse" style={{ width: '100%' }}></div>
              ) : (
                <div 
                  className="bg-green-500 h-3 rounded-full transition-all duration-500 ease-out" 
                  style={{ width: `${progressPercentage}%` }}
                ></div>
              )}
            </div>
            {referralCount >= targetReferrals && (
              <p className="text-xs text-green-400 mt-2 font-medium flex items-center gap-1">
                🎉 Goal reached! Contact support on WhatsApp to claim your payout.
              </p>
            )}
          </div>
        </div>

        <Card className="bg-slate-900 border-slate-800 shadow-none">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Gift className="h-5 w-5 text-blue-500" />
              Your Referral Link
            </CardTitle>
            <CardDescription className="text-slate-400">
              Share this link. When your friend signs up and buys their first number, you get ₦1,000 instantly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {!hasHydrated || !user ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full bg-slate-800" />
                <Skeleton className="h-12 w-full bg-slate-800" />
              </div>
            ) : !referralCode ? (
              <div className="text-center p-4 bg-red-950/50 border border-red-900 rounded-lg text-red-400 text-sm">
                No referral code found for your account. Please log out and log back in.
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1 bg-slate-950 border border-slate-700 rounded-lg p-3 text-slate-300 font-mono text-sm overflow-hidden text-ellipsis whitespace-nowrap flex items-center">
                    {referralLink}
                  </div>
                  <Button onClick={copyToClipboard} className="bg-white text-black hover:bg-slate-200 font-semibold">
                    {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                    {copied ? 'Copied' : 'Copy Link'}
                  </Button>
                </div>

                <Button onClick={shareOnWhatsApp} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold h-12">
                  <Share2 className="h-5 w-5 mr-2" />
                  Share on WhatsApp
                </Button>
              </>
            )}

            <div className="bg-blue-950/50 border border-blue-900 rounded-lg p-4 mt-4">
              <h3 className="text-blue-200 font-semibold mb-2 flex items-center gap-2">
                 <TrendingUp className="h-4 w-4" /> How it works:
              </h3>
              <ol className="list-decimal list-inside text-sm text-blue-300/80 space-y-2">
                <li>Share your unique link with friends.</li>
                <li>They sign up and verify their email.</li>
                <li><strong className="text-blue-200">Important:</strong> The ₦1,000 is credited to your wallet only after they fund their wallet and buy their first number.</li>
                <li>Once you reach ₦5,000 in referral earnings, message us on WhatsApp to withdraw to your bank.</li>
              </ol>
            </div>

          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
