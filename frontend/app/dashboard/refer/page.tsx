// frontend/app/dashboard/refer/page.tsx
'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuthStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Gift, Copy, Check, Share2, Landmark, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';

export default function ReferPage() {
  const user = useAuthStore((s) => s.user);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);
  const [copied, setCopied] = useState(false);

  // Safely grab the code only if user data is loaded
  const referralCode = user?.referralCode;
  const referralLink = referralCode ? `https://otp360.store/signup?ref=${referralCode}` : '';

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

        {/* THE PAYOUT SELLING POINT */}
        <div className="bg-green-950/50 border border-green-900 rounded-xl p-4 flex items-start gap-3 shadow-sm">
          <Landmark className="h-6 w-6 text-green-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-green-400">💸 Instant Bank Payouts Available!</h3>
            <p className="text-sm text-green-200/70 mt-1">
              You are not just earning wallet credit. Once your referral earnings reach ₦5,000, you can withdraw directly to your Opay, Palmpay, or Bank account. Cash out your hustle!
            </p>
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
            
            {/* LOADING STATE & ERROR HANDLING */}
            {!hasHydrated || !user ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full bg-slate-800" />
                <Skeleton className="h-12 w-full bg-slate-800" />
              </div>
            ) : !referralCode ? (
              <div className="text-center p-4 bg-red-950/50 border border-red-900 rounded-lg text-red-400 text-sm">
                No referral code found for your account. Please log out and log back in, or contact support.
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
              <h3 className="text-blue-200 font-semibold mb-2">How it works:</h3>
              <ol className="list-decimal list-inside text-sm text-blue-300/80 space-y-1">
                <li>Share your unique link with friends.</li>
                <li>They sign up and verify their email.</li>
                <li>When they rent their first number, you get ₦1,000 in your wallet!</li>
              </ol>
            </div>

             {/* WITHDRAWAL CARD */}
      <Card className="bg-slate-900 border-slate-800 shadow-none">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Landmark className="h-5 w-5 text-green-500" />
            Withdraw to Bank
          </CardTitle>
          <CardDescription className="text-slate-400">
            Cash out your referral earnings directly to your Opay, Palmpay, or Bank account. (Minimum ₦5,000).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => setWithdrawDialogOpen(true)} className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold">
            <ArrowUpRight className="h-4 w-4 mr-2" /> Request Withdrawal
          </Button>
        </CardContent>
      </Card>

          </CardContent>
        </Card>
      </div>

       {/* WITHDRAWAL DIALOG */}
      <Dialog open={withdrawDialogOpen} onOpenChange={setWithdrawDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle>Withdraw to Bank</DialogTitle>
            <DialogDescription className="text-slate-400">
              Enter your bank details. We process withdrawals manually within 24 hours.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleWithdraw} className="space-y-4 py-4">
            <div>
              <Label className="text-slate-300">Amount (₦)</Label>
              <Input type="number" required min="5000" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} placeholder="5000" className="bg-slate-950 border-slate-700 text-white" />
            </div>
            <div>
              <Label className="text-slate-300">Bank Name</Label>
              <Input required value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="e.g., Opay, Palmpay, GTBank" className="bg-slate-950 border-slate-700 text-white" />
            </div>
            <div>
              <Label className="text-slate-300">Account Number</Label>
              <Input required value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder="0123456789" className="bg-slate-950 border-slate-700 text-white" />
            </div>
            <div>
              <Label className="text-slate-300">Account Name</Label>
              <Input required value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="John Doe" className="bg-slate-950 border-slate-700 text-white" />
            </div>
            <Button type="submit" disabled={withdrawMutation.isPending} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold h-11">
              {withdrawMutation.isPending ? 'Submitting...' : 'Submit Request'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      
    </ProtectedRoute>
  );
}
