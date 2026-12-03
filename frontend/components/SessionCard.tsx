// frontend/components/SessionCard.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useResendNumber } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Clock, RefreshCcw } from 'lucide-react';

export function SessionCard({ session }: { session: any }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const resendMutation = useResendNumber();
  const router = useRouter();

  // Check if the session is expired/cancelled AND less than 48 hours old
  const isExpired = session.status === 'EXPIRED' || session.status === 'CANCELLED';
  const hoursSinceCreation = (Date.now() - new Date(session.createdAt).getTime()) / (1000 * 60 * 60);
  const canResend = isExpired && hoursSinceCreation <= 48;

  const handleResend = async () => {
    try {
      const res = await resendMutation.mutateAsync(session.phoneNumber);
      toast.success('Number reactivated! Redirecting to session...');
      setDialogOpen(false);
      router.push(`/dashboard/session/${encodeURIComponent(res.phoneNumber)}`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to reactivate number.');
      setDialogOpen(false);
    }
  };

  return (
    <>
      <Card className="bg-slate-900 border-slate-800 shadow-sm transition-all hover:border-slate-700">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <span className={`text-xs font-bold px-2 py-1 rounded-md ${
                session.status === 'ACTIVE' ? 'bg-green-950/50 text-green-500' : 
                session.status === 'COMPLETED' ? 'bg-blue-950/50 text-blue-500' : 
                'bg-red-950/50 text-red-500'
              }`}>
                {session.status}
              </span>
              <span className="text-sm font-medium text-slate-300 capitalize">{session.service}</span>
            </div>
            <span className="text-xs text-slate-500">{session.country_name || session.country_code}</span>
          </div>

          <div className="font-mono text-lg font-semibold text-white mb-2">
            {session.phoneNumber}
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400 mb-4">
            <span>₦{(session.costCents / 100).toLocaleString('en-NG')}</span>
            <span>·</span>
            <span>{new Date(session.createdAt).toLocaleDateString()}</span>
          </div>

          <div className="flex gap-2">
            <Link href={`/dashboard/session/${session.phoneNumber}`} className="flex-1">
              <Button variant="outline" className="w-full bg-transparent border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white">
                View Details
              </Button>
            </Link>

            {canResend && (
              <Button 
                onClick={() => setDialogOpen(true)}
                className="flex-1 bg-slate-800 text-blue-400 hover:bg-slate-700 hover:text-blue-300 border border-slate-700"
              >
                <RefreshCcw className="h-4 w-4 mr-2" />
                Resend OTP
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* THE RESEND WARNING DIALOG */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-500" />
              Reactivate this Number?
            </DialogTitle>
            <DialogDescription className="text-slate-400 mt-2">
              We will attempt to reopen this specific number with our telecom provider for 15 minutes so you can receive a new OTP.
            </DialogDescription>
          </DialogHeader>
          
                    <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg my-2 space-y-3">
             <div className="flex justify-between items-center text-sm">
                <span className="text-slate-400">Reactivation Fee:</span>
                {/* DYNAMIC PRICE HERE */}
                <span className="font-bold text-white">
                  ₦{(session.costCents / 100).toLocaleString('en-NG')}
                </span>
             </div>
             <p className="text-xs text-amber-500/80 leading-relaxed border-t border-slate-800 pt-3">
               ⚠️ <strong>Please Note:</strong> Our provider charges us a full fee to reopen closed numbers. If the carrier has permanently recycled this number, delivery is not guaranteed. If the provider fails to reopen it, your funds will be automatically refunded to your wallet.
             </p>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2 mt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="border-slate-700 text-slate-300 hover:bg-slate-800">
              Cancel
            </Button>
            <Button onClick={handleResend} disabled={resendMutation.isPending} className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto">
              {/* DYNAMIC BUTTON TEXT */}
              {resendMutation.isPending ? 'Processing...' : `Pay ₦${(session.costCents / 100).toLocaleString('en-NG')} & Resend`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
