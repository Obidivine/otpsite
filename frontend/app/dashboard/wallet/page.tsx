// frontend/app/dashboard/wallet/page.tsx
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Skeleton } from '@/components/ui/skeleton';
import { useBalance, useTransactions, useTopupInit, useTopupCheckout, usePaystackInit, useRequestWithdrawal } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowDownCircle, HelpCircle, ArrowUpCircle, Wallet, Banknote, Receipt, ArrowUpRight, Landmark } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import Link from 'next/link';

const PRESET_AMOUNTS = [100000, 300000, 500000, 1000000]; 

export default function WalletPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center">
          <div className="text-slate-500">Loading wallet...</div>
        </div>
      }>
        <WalletContent />
      </Suspense>
    </ProtectedRoute>
  );
}

function WalletContent() {
  const paystackMutation = usePaystackInit();
  const searchParams = useSearchParams();
  const returnStatus = searchParams?.get('status');

  const { data: balanceData, refetch: refetchBalance } = useBalance();
  const { data: txData, refetch: refetchTx } = useTransactions();

  // Top Up State
  const [amountCents, setAmountCents] = useState<number>(100000); 
  const [customAmount, setCustomAmount] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Withdrawal State
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false);
  const withdrawMutation = useRequestWithdrawal();

  const initMutation = useTopupInit();
  const checkoutMutation = useTopupCheckout();

  useEffect(() => {
    if (returnStatus === 'success' || returnStatus === 'successful') {
      toast.success('Payment received! Updating your balance...');
      setTimeout(() => { refetchBalance(); refetchTx(); }, 2000);
    }
  }, [returnStatus, refetchBalance, refetchTx]);

  const balanceCents = balanceData?.balanceCents ?? 0;
  const balanceNaira = `₦${(balanceCents / 100).toLocaleString('en-NG')}`;
  const transactions = txData?.transactions ?? [];

  function selectPreset(cents: number) {
    setAmountCents(cents);
    setCustomAmount('');
    setError(null);
  }

  function handleCustomAmountChange(value: string) {
    const cleaned = value.replace(/[^0-9.]/g, '');
    setCustomAmount(cleaned);
    if (cleaned) {
      const naira = parseFloat(cleaned);
      if (!isNaN(naira) && naira > 0) {
        setAmountCents(Math.round(naira * 100)); 
        setError(null);
      } else setAmountCents(0);
    } else setAmountCents(0);
  }

  function openConfirmation() {
    setError(null);
    if (amountCents < 100000) return setError('Minimum top-up amount is ₦1,000.');
    if (amountCents > 50000000) return setError('Maximum top-up amount is ₦500,000.');
    setDialogOpen(true);
  }

  async function handleTopup(provider: 'flutterwave' | 'paystack') {
    setError(null);
    setDialogOpen(false);
    try {
      if (provider === 'flutterwave') {
        const initResult = await initMutation.mutateAsync({ amountCents });
        const checkoutResult = await checkoutMutation.mutateAsync({ txRef: initResult.txRef });
        window.location.href = checkoutResult.checkoutUrl;
      } else {
        const result = await paystackMutation.mutateAsync({ amountCents });
        window.location.href = result.authorization_url;
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Failed to start top-up.');
    }
  }

  async function handleWithdraw(e: React.FormEvent) {
    e.preventDefault();
    try {
      await withdrawMutation.mutateAsync({
        amountCents: Math.round(parseFloat(withdrawAmount) * 100),
        bankName,
        accountNumber,
        accountName
      });
      toast.success('Withdrawal request submitted! We will process it shortly.');
      setWithdrawDialogOpen(false);
      setWithdrawAmount('');
      setBankName('');
      setAccountNumber('');
      setAccountName('');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to request withdrawal.');
    }
  }

  const amountNaira = `₦${(amountCents / 100).toLocaleString('en-NG')}`;
  const isProcessing = initMutation.isPending || checkoutMutation.isPending;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Wallet</h1>
        <p className="text-slate-400 mt-1">Top up your balance, withdraw earnings, and review history.</p>
      </div>

      {/* BALANCE CARD */}
      <Card className="bg-slate-900 border-slate-800 shadow-none">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-400">Current Balance</CardTitle>
          <Wallet className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold text-white">{balanceNaira}</div>
          <p className="text-xs text-slate-500 mt-1">Available for new rentals & withdrawals</p>
        </CardContent>
      </Card>

      {/* TOP UP CARD */}
      <Card className="bg-slate-900 border-slate-800 shadow-none">
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle className="text-white">Top Up</CardTitle>
            <CardDescription className="text-slate-400">Choose an amount in Naira to fund your wallet.</CardDescription>
          </div>
          <Link href="/dashboard/help" className="text-sm font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors">
            <HelpCircle className="h-4 w-4" /> Help
          </Link>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-xs uppercase tracking-wide text-slate-500">Quick amounts</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
              {PRESET_AMOUNTS.map((cents) => (
                <Button key={cents} type="button" variant={amountCents === cents && !customAmount ? 'default' : 'outline'} onClick={() => selectPreset(cents)}
                  className={amountCents === cents && !customAmount ? 'bg-blue-600 text-white' : 'bg-transparent border-slate-700 text-slate-300 hover:bg-slate-800'}>
                  ₦{(cents / 100).toLocaleString('en-NG')}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="customAmount" className="text-xs uppercase tracking-wide text-slate-500">Or enter custom amount</Label>
            <div className="relative mt-2">
              <Banknote className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <Input id="customAmount" type="text" inputMode="decimal" placeholder="0.00" value={customAmount} onChange={(e) => handleCustomAmountChange(e.target.value)} className="pl-9 bg-slate-950 border-slate-700 text-white" />
            </div>
          </div>

          {error && <div className="text-sm text-red-400 bg-red-950/50 border border-red-900 rounded-md p-3">{error}</div>}

          <div className="pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-400">You're topping up:</span>
              <span className="text-lg font-semibold text-white">{amountNaira}</span>
            </div>
            <Button onClick={openConfirmation} disabled={amountCents < 100000 || isProcessing} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
              {isProcessing ? 'Processing...' : `Top Up ${amountNaira}`}
            </Button>
          </div>
        </CardContent>
      </Card>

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

      {/* TRANSACTION HISTORY */}
      <Card className="bg-slate-900 border-slate-800 shadow-none">
        <CardHeader>
          <CardTitle className="text-white">Transaction History</CardTitle>
          <CardDescription className="text-slate-400">Your most recent wallet activity</CardDescription>
        </CardHeader>
        <CardContent>
          {!txData ? (
            <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-lg bg-slate-800" />)}</div>
          ) : transactions.length === 0 ? (
            <EmptyState icon={Receipt} title="No transactions yet" description="Your deposits, refunds, and rental charges will appear here." actionLabel="Top Up Wallet" onAction={() => { document.getElementById('customAmount')?.focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
          ) : (
            <div className="space-y-2">
              {transactions.map((tx) => {
                const isCredit = tx.amount_cents > 0;
                const Icon = isCredit ? ArrowDownCircle : ArrowUpCircle;
                const color = isCredit ? 'text-green-500' : 'text-slate-400';
                const sign = isCredit ? '+' : '-';
                return (
                  <div key={tx.reference} className="flex items-center justify-between py-3 border-b border-slate-800 last:border-0">
                    <div className="flex items-center gap-3">
                      <Icon className={`h-5 w-5 ${color}`} />
                      <div>
                        <div className="text-sm font-medium capitalize text-white">{tx.type.toLowerCase()}</div>
                        <div className="text-xs text-slate-500">{new Date(tx.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                    <div className={`font-mono font-medium ${color}`}>{sign}₦{(Math.abs(tx.amount_cents) / 100).toLocaleString('en-NG')}</div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* TOP UP DIALOG */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle>Confirm Top-Up</DialogTitle>
            <DialogDescription className="text-slate-400">You're about to add funds to your wallet.</DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Amount</span>
              <span className="font-semibold text-lg text-white">{amountNaira}</span>
            </div>
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-800">You'll be redirected to Paystack to complete the payment.</p>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={isProcessing} className="border-slate-700 text-slate-300 hover:bg-slate-800">Cancel</Button>
            <Button onClick={() => handleTopup('paystack')} disabled={isProcessing} className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto">
              {isProcessing ? 'Redirecting...' : 'Pay with Paystack'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
    </div>
  );
}
