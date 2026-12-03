'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuthStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Gift, Copy, Check, Share2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

export default function ReferPage() {
  const user = useAuthStore((s) => s.user);
  const [copied, setCopied] = useState(false);

  // If user doesn't have a code yet, we handle it gracefully
  const referralCode = user?.referralCode || 'Loading...';
  const referralLink = `https://otp360.store/signup?ref=${referralCode}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success('Referral link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const shareOnWhatsApp = () => {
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

        <Card className="bg-slate-900 border-slate-800 shadow-none">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Gift className="h-5 w-5 text-green-500" />
              Your Referral Link
            </CardTitle>
            <CardDescription className="text-slate-400">
              Share this link. When your friend signs up and buys their first number, you get ₦1,000 instantly.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 bg-slate-950 border border-slate-700 rounded-lg p-3 text-slate-300 font-mono text-sm overflow-hidden text-ellipsis whitespace-nowrap flex items-center">
                {referralLink}
              </div>
              <Button onClick={copyToClipboard} className="bg-white text-black hover:bg-slate-200">
                {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                {copied ? 'Copied' : 'Copy Link'}
              </Button>
            </div>

            <Button onClick={shareOnWhatsApp} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold h-12">
              <Share2 className="h-5 w-5 mr-2" />
              Share on WhatsApp
            </Button>

            <div className="bg-blue-950/50 border border-blue-900 rounded-lg p-4 mt-4">
              <h3 className="text-blue-200 font-semibold mb-2">How it works:</h3>
              <ol className="list-decimal list-inside text-sm text-blue-300/80 space-y-1">
                <li>Share your unique link with friends.</li>
                <li>They sign up and verify their email.</li>
                <li>When they rent their first number, you get ₦1,000 in your wallet!</li>
              </ol>
            </div>

          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
