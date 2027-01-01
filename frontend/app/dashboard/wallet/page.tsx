'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Skeleton } from '@/components/ui/skeleton';
import { useBalance, useTransactions, usePaymentMethods, useInitTopup } from '@/lib/queries';
import { useAuthStore } from '@/lib/store';
import { formatMoney, getCurrencySymbol } from '@/lib/currency';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowDownCircle, HelpCircle, ArrowUpCircle, Wallet, Banknote, Receipt, Loader2 } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import Link from 'next/link';

const PRESETS: Record<'NGN' | 'USD' | 'EUR', number[]> = {
  NGN: [100000, 300000, 500000, 1000000],
  USD: [500, 1000, 2500, 5000],
  EUR: [500, 1000, 2500, 5000],
};

const MIN_TOPUP: Record<'NGN' | 'USD' | 'EUR', number> = {
  NGN: 100000, USD: 500, EUR: 500,
};

const MAX_TOPUP: Record<'NGN' | 'USD' | 'EUR', number> = {
  NGN: 50000000, USD: 500000, EUR: 500000,
};

const PROVIDER_LABELS: Record<string, { label: string; note: string }> = {
<<<<<<< HEAD
  paystack: { label: 'Paystack', note: 'Card / Bank / Transfer (NGN)' },
  /*flutterwave: { label: 'Flutterwave', note: 'Card / Bank / Mobile money' },*/
  nowpayments: { label: 'Crypto', note: 'USDT, BTC, ETH, etc.' },
=======
  paystack: { label: 'Paystack', note: 'For Naira payments (NGN)' },
  flutterwave: { label: 'Flutterwave', note: 'International card payments' },
  nowpayments: { label: 'Crypto', note: 'Trade with your preferred coin ($10+)' },
>>>>>>> 2d1f0562cf7d5e47db61fe14ae35e98eb301c35e
};

export default function WalletPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center"><div className="text-slate-500">Loading wallet...</div></div>}>
        <WalletContent />
      </Suspense>
    </ProtectedRoute>
  );
}

function WalletContent() {
  const searchParams = useSearchParams();
  const returnStatus = searchParams?.get('status');

  const user = useAuthStore((s) => s.user);
  const currency = (user?.wallet_currency || 'NGN') as 'NGN' | 'USD' | 'EUR';

  const { data: balanceData, refetch: refetchBalance } = useBalance();
  const { data: txData, refetch: refetchTx } = useTransactions();
  const { data: methodsData, isLoading: methodsLoading } = usePaymentMethods(currency);
  const initMutation = useInitTopup();

  const providers: Array<{ name: string; supportedCurrencies: string[] }> = methodsData?.providers ?? [];

  const presets = PRESETS[currency];
  const [amountCents, setAmountCents] = useState<number>(presets[0]);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingProvider, setPendingProvider] = useState<string | null>(null);

  const [cryptoNoticeOpen, setCryptoNoticeOpen] = useState(false);
  const [cryptoAcknowledged, setCryptoAcknowledged] = useState(false);

  useEffect(() => {
    setAmountCents(PRESETS[currency][0]);
    setCustomAmount('');
  }, [currency]);

  useEffect(() => {
    if (returnStatus === 'success' || returnStatus === 'successful') {
      toast.success('Payment received! Updating your balance...');
      setTimeout(() => { refetchBalance(); refetchTx(); }, 2000);
    }
  }, [returnStatus, refetchBalance, refetchTx]);

  const balanceCents = balanceData?.balanceCents ?? 0;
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
      const n = parseFloat(cleaned);
      if (!isNaN(n) && n > 0) {
        setAmountCents(Math.round(n * 100));
        setError(null);
      } else setAmountCents(0);
    } else setAmountCents(0);
  }

  function openConfirmation() {
    setError(null);
    if (amountCents < MIN_TOPUP[currency]) {
      return setError(`Minimum top-up is ${formatMoney(MIN_TOPUP[currency], currency)}.`);
    }
    if (amountCents > MAX_TOPUP[currency]) {
      return setError(`Maximum top-up is ${formatMoney(MAX_TOPUP[currency], currency)}.`);
    }
    setDialogOpen(true);
  }

  async function startTopup(providerName: string) {
    setError(null);
    setPendingProvider(providerName);
    try {
      const result = await initMutation.mutateAsync({ provider: providerName, amountMinor: amountCents });
      window.location.href = result.redirectUrl;
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || 'Failed to start top-up.');
      setPendingProvider(null);
    }
  }

  async function handleTopup(providerName: string) {
    if (providerName === 'nowpayments') {
      setCryptoAcknowledged(false);
      setCryptoNoticeOpen(true);
      return;
    }
    await startTopup(providerName);
  }

  const amountDisplay = formatMoney(amountCents, currency);
  const symbol = getCurrencySymbol(currency);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Wallet</h1>
        <p className="text-slate-400 mt-1">Top up your balance and review your history.</p>
      </div>

      <Card className="bg-slate-900 border-slate-800 shadow-none">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-400">Current Balance</CardTitle>
          <Wallet className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold text-white">{formatMoney(balanceCents, currency)}</div>
          <p className="text-xs text-slate-500 mt-1">Available for new rentals</p>
        </CardContent>
      </Card>

      <Card className="bg-slate-900 border-slate-800 shadow-none">
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle className="text-white">Top Up</CardTitle>
            <CardDescription className="text-slate-400">
              Choose an amount in {currency} to fund your wallet.
            </CardDescription>
          </div>
          <Link href="/dashboard/help" className="text-sm font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors">
            <HelpCircle className="h-4 w-4" /> Help
          </Link>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-xs uppercase tracking-wide text-slate-500">Quick amounts</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
              {presets.map((cents) => (
                <Button key={cents} type="button" variant={amountCents === cents && !customAmount ? 'default' : 'outline'} onClick={() => selectPreset(cents)}
                  className={amountCents === cents && !customAmount ? 'bg-blue-600 text-white' : 'bg-transparent border-slate-700 text-slate-300 hover:bg-slate-800'}>
                  {formatMoney(cents, currency)}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="customAmount" className="text-xs uppercase tracking-wide text-slate-500">Or enter custom amount</Label>
            <div className="relative mt-2">
              <Banknote className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <Input id="customAmount" type="text" inputMode="decimal" placeholder={`${symbol}0.00`} value={customAmount} onChange={(e) => handleCustomAmountChange(e.target.value)} className="pl-9 bg-slate-950 border-slate-700 text-white" />
            </div>
          </div>

          {error && <div className="text-sm text-red-400 bg-red-950/50 border border-red-900 rounded-md p-3">{error}</div>}

          <div className="pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-400">You're topping up:</span>
              <span className="text-lg font-semibold text-white">{amountDisplay}</span>
            </div>
            <Button onClick={openConfirmation} disabled={amountCents < MIN_TOPUP[currency] || initMutation.isPending} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
              {initMutation.isPending ? 'Processing...' : `Top Up ${amountDisplay}`}
            </Button>
            <p className="text-xs text-slate-500 mt-2 text-center">
<<<<<<< HEAD
              Paying with crypto?{' '}
              <button
                type="button"
                onClick={() => { setCryptoAcknowledged(false); setCryptoNoticeOpen(true); }}
                className="text-blue-400 hover:underline"
              >
                Read the crypto payment rules
              </button>{' '}
              before you send funds.
            </p>
=======
  Crypto is best for <b>$10+</b> top-ups.{' '}
  <button
    type="button"
    onClick={() => { setCryptoAcknowledged(false); setCryptoNoticeOpen(true); }}
    className="text-blue-400 hover:underline"
  >
    Read the crypto payment rules
  </button>
</p>
>>>>>>> 2d1f0562cf7d5e47db61fe14ae35e98eb301c35e
          </div>
        </CardContent>
      </Card>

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
              {transactions.map((tx: any) => {
                const isCredit = tx.amount_cents > 0;
                const Icon = isCredit ? ArrowDownCircle : ArrowUpCircle;
                const color = isCredit ? 'text-green-500' : 'text-slate-400';
                const sign = isCredit ? '+' : '-';
                const txCurrency = tx.currency || currency;
                return (
                  <div key={tx.reference} className="flex items-center justify-between py-3 border-b border-slate-800 last:border-0">
                    <div className="flex items-center gap-3">
                      <Icon className={`h-5 w-5 ${color}`} />
                      <div>
                        <div className="text-sm font-medium capitalize text-white">{tx.type.toLowerCase()}</div>
                        <div className="text-xs text-slate-500">{new Date(tx.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                    <div className={`font-mono font-medium ${color}`}>{sign}{formatMoney(Math.abs(tx.amount_cents), txCurrency)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* CHOOSE PAYMENT METHOD DIALOG */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle>Choose Payment Method</DialogTitle>
            <DialogDescription className="text-slate-400">
              You're about to add {amountDisplay} to your wallet.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-sm text-slate-400">Amount</span>
              <span className="font-semibold text-lg text-white">{amountDisplay}</span>
            </div>

            {methodsLoading ? (
              <div className="flex items-center justify-center py-6 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading payment methods...
              </div>
            ) : providers.length === 0 ? (
              <div className="text-sm text-amber-400 bg-amber-950/30 border border-amber-900 rounded p-3">
                No payment method is currently available for {currency}. Please contact support.
              </div>
            ) : (
              <div className="space-y-2">
                {providers.map((p) => {
                  const meta = PROVIDER_LABELS[p.name] || { label: p.name, note: '' };
                  const isPending = pendingProvider === p.name;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      disabled={initMutation.isPending}
                      onClick={() => handleTopup(p.name)}
                      className="w-full flex items-center justify-between gap-3 rounded-lg border border-slate-700 hover:border-blue-500 hover:bg-blue-950/20 px-4 py-3 text-left transition-colors disabled:opacity-50"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white">Pay with {meta.label}</div>
                        {meta.note && <div className="text-xs text-slate-500">{meta.note}</div>}
                      </div>
                      {isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                      ) : (
                        <span className="text-blue-400 text-sm">→</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={initMutation.isPending} className="border-slate-700 text-slate-300 hover:bg-slate-800 w-full sm:w-auto">
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CRYPTO WARNING MODAL */}
      <Dialog
        open={cryptoNoticeOpen}
        onOpenChange={(open) => {
          setCryptoNoticeOpen(open);
          if (!open) {
            setCryptoAcknowledged(false);
            setPendingProvider(null);
          }
        }}
      >
        <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-400">
              ⚠️ Read Before Paying with Crypto
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Crypto payments are irreversible. Once you send, there is no refund. Please read all rules before continuing.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm text-slate-300">
            <div className="bg-red-950/30 border border-red-900/50 rounded-lg p-4">
              <p className="font-semibold text-red-400 mb-1">1. Send the exact coin on the exact network.</p>
              <p className="text-red-200/80 text-xs">
                The payment page will show a specific coin and network (for example, <b>USDT on BSC / BEP20</b>).
                Sending a different coin or using a different network (ERC20, TRC20, etc.) to that address
                will <b>permanently lose your funds</b>.
              </p>
            </div>

            <div className="bg-amber-950/30 border border-amber-900/50 rounded-lg p-4">
<<<<<<< HEAD
              <p className="font-semibold text-amber-400 mb-1">2. Minimum payment is enforced.</p>
              <p className="text-amber-200/80 text-xs">
                Any amount below the minimum shown on the payment page will not be credited to your wallet.
              </p>
            </div>

=======
  <p className="font-semibold text-amber-400 mb-1">2. Crypto is for $10+ top-ups.</p>
  <p className="text-amber-200/80 text-xs">
    Crypto minimums are dynamic and can be above $5. We recommend crypto for top-ups of <b>$10 or more</b>.
    For smaller amounts, use <b>Flutterwave (card)</b> or instead — they are faster and cheaper for small payments.
  </p>
</div>
>>>>>>> 2d1f0562cf7d5e47db61fe14ae35e98eb301c35e
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
              <p className="font-semibold text-white mb-1">3. Some exchanges and regions are blocked.</p>
              <p className="text-slate-400 text-xs">
                Funds from exchanges including KuCoin, MEXC, Cryptomus, Netex24, and others,
                or from sanctioned regions (Iran, North Korea, Myanmar, Russia, Belarus, occupied Ukraine),
                will be refused, held, or returned. Use Bybit, Binance, or a personal wallet to be safe.
              </p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
              <p className="font-semibold text-white mb-1">4. Wait for confirmations.</p>
              <p className="text-slate-400 text-xs">
                Your wallet will be credited only after the blockchain confirms the transaction
                (usually 1–30 minutes depending on the network). Do not close the payment page until you see the confirmation.
              </p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
              <p className="font-semibold text-white mb-1">5. Only send from a wallet you control.</p>
              <p className="text-slate-400 text-xs">
                Sending directly from an exchange withdrawal address is fine, but if the exchange freezes or
                claws back the transaction, we cannot recover the funds. Personal wallets are safest.
              </p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
              <p className="font-semibold text-white mb-1">6. Refund window.</p>
              <p className="text-slate-400 text-xs">
                Unused crypto funds are refundable within 14 days to the original payment method.
                Once funds are used (spent on orders), they are no longer refundable.
              </p>
            </div>

            <label className="flex items-start gap-2 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cryptoAcknowledged}
                onChange={(e) => setCryptoAcknowledged(e.target.checked)}
                className="mt-1"
              />
              <span className="text-xs text-slate-300">
                I have read and understand these rules. I will send the correct coin on the correct network.
              </span>
            </label>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setCryptoNoticeOpen(false);
                setCryptoAcknowledged(false);
              }}
              className="border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </Button>
            <Button
              disabled={!cryptoAcknowledged || initMutation.isPending}
              onClick={async () => {
                setCryptoNoticeOpen(false);
                await startTopup('nowpayments');
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {initMutation.isPending ? 'Redirecting...' : 'Continue to Payment →'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
