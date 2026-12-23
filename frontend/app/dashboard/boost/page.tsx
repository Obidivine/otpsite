// frontend/app/dashboard/boost/page.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import {
  useBoostServices,
  useBoostOrders,
  useCreateBoostOrder,
  useBalance,
  useCustomRequest,
} from '@/lib/queries';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TrendingUp, Calculator, MessageCircle, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

type BoostService = {
  id: number;
  platform: string;
  service_name: string;
  rate_per_1000_cents: number;
  min_qty: number;
  max_qty: number;
};

type BoostOrder = {
  id: number;
  platform: string;
  service_name: string;
  link: string;
  quantity: number;
  charge_cents: number;
  status: string;
  created_at: string;
};

export default function BoostPage() {
  const [tab, setTab] = useState<'new' | 'history'>('new');
  const [showSupportModal, setShowSupportModal] = useState(false);

  return (
    <ProtectedRoute>
      <div className="max-w-4xl mx-auto space-y-6 pb-12">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <TrendingUp className="h-8 w-8 text-blue-500" />
            Account Boosting
          </h1>
          <p className="text-slate-400 mt-1">
            Grow your followers, likes, and engagement. Orders delivered within 5–15 mins.
          </p>
        </div>

        <div className="flex gap-2 border-b border-slate-800">
          <button
            onClick={() => setTab('new')}
            className={`px-4 py-2 text-sm font-semibold transition-colors ${
              tab === 'new'
                ? 'text-white border-b-2 border-blue-500'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            New Order
          </button>
          <button
            onClick={() => setTab('history')}
            className={`px-4 py-2 text-sm font-semibold transition-colors ${
              tab === 'history'
                ? 'text-white border-b-2 border-blue-500'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            My Orders
          </button>
        </div>

        {tab === 'new' ? <NewOrderTab /> : <MyOrdersTab />}

        <div className="text-center pt-4">
          <button
            onClick={() => setShowSupportModal(true)}
            className="inline-flex items-center gap-2 text-sm text-blue-500 hover:text-blue-400 hover:underline"
          >
            <MessageCircle className="h-4 w-4" />
            Can't find a service? Request via support
          </button>
        </div>

        {showSupportModal && (
          <SupportRequestModal onClose={() => setShowSupportModal(false)} />
        )}
      </div>
    </ProtectedRoute>
  );
}

function NewOrderTab() {
  const { data: servicesData, isLoading: servicesLoading } = useBoostServices();
  const { data: balanceData } = useBalance();
  const createOrder = useCreateBoostOrder();

  const services: BoostService[] = servicesData?.services ?? [];

  const rawBalance =
    (balanceData as any)?.balanceCents ?? (balanceData as any)?.balance_cents ?? 0;
  const balanceCents = parseInt(String(rawBalance), 10);

  const platforms: string[] = useMemo(
    () => Array.from(new Set<string>(services.map((s) => s.platform))),
    [services]
  );

  const [platform, setPlatform] = useState('');
  const [serviceId, setServiceId] = useState<number | ''>('');
  const [link, setLink] = useState('');
  const [quantity, setQuantity] = useState('');

  const platformServices = useMemo(
    () => services.filter((s) => s.platform === platform),
    [services, platform]
  );

  useEffect(() => {
    setServiceId('');
  }, [platform]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) || null,
    [services, serviceId]
  );

  const qty = parseInt(quantity, 10);
  const validQty = Boolean(
    selectedService &&
      !isNaN(qty) &&
      qty >= selectedService.min_qty &&
      qty <= selectedService.max_qty
  );

  const chargeCents =
    selectedService && validQty
      ? Math.ceil((qty / 1000) * selectedService.rate_per_1000_cents)
      : 0;

  const canAfford = chargeCents > 0 && balanceCents >= chargeCents;
  const linkLooksValid = /^https?:\/\//i.test(link.trim());

  const readyToSubmit =
    !!selectedService && validQty && linkLooksValid && canAfford && !createOrder.isPending;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!readyToSubmit || !selectedService) return;
    try {
      await createOrder.mutateAsync({
        serviceId: selectedService.id,
        link: link.trim(),
        quantity: qty,
      });
      toast.success('Order placed! Check your email shortly.');
      setLink('');
      setQuantity('');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to place order.');
    }
  }

  if (servicesLoading) {
    return (
      <div className="text-center py-10 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
        Loading services...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="bg-slate-900 border-slate-800 shadow-none lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-white">Place a Boost Order</CardTitle>
          <CardDescription className="text-slate-400">
            Choose a platform, select a service, and paste the link you want boosted.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label className="text-slate-300">Choose Platform</Label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="">Select a platform...</option>
                {platforms.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-slate-300">Service</Label>
              <select
                value={serviceId}
                onChange={(e) =>
                  setServiceId(e.target.value ? parseInt(e.target.value, 10) : '')
                }
                disabled={!platform}
                className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm focus:outline-none focus:border-blue-500 disabled:opacity-50"
              >
                <option value="">
                  {platform ? 'Select a service...' : 'Choose platform first'}
                </option>
                {platformServices.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.service_name} — ₦{(s.rate_per_1000_cents / 100).toLocaleString()}/1K
                  </option>
                ))}
              </select>
              {selectedService && (
                <p className="text-xs text-slate-500 mt-1">
                  Min: {selectedService.min_qty.toLocaleString()} · Max:{' '}
                  {selectedService.max_qty.toLocaleString()}
                </p>
              )}
            </div>

            <div>
              <Label className="text-slate-300">Target Link</Label>
              <Input
                type="url"
                required
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://instagram.com/yourprofile or target post URL"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
              {link && !linkLooksValid && (
                <p className="text-xs text-red-400 mt-1">
                  Link must start with http:// or https://
                </p>
              )}
            </div>

            <div>
              <Label className="text-slate-300">Quantity</Label>
              <Input
                type="number"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder={
                  selectedService
                    ? `Between ${selectedService.min_qty} and ${selectedService.max_qty}`
                    : 'Select a service first'
                }
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
              {quantity && selectedService && !validQty && (
                <p className="text-xs text-red-400 mt-1">
                  Quantity must be between {selectedService.min_qty.toLocaleString()} and{' '}
                  {selectedService.max_qty.toLocaleString()}.
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={!readyToSubmit}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              {createOrder.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Placing order...
                </>
              ) : (
                `Pay ₦${chargeCents > 0 ? (chargeCents / 100).toLocaleString() : '0'} with Wallet`
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="bg-slate-900 border-slate-800 shadow-none h-fit">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2 text-base">
            <Calculator className="h-4 w-4 text-blue-500" />
            Order Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <SummaryRow
            label="Service"
            value={
              selectedService
                ? `${selectedService.platform} — ${selectedService.service_name}`
                : '—'
            }
          />
          <SummaryRow
            label="Rate / 1K"
            value={
              selectedService
                ? `₦${(selectedService.rate_per_1000_cents / 100).toLocaleString()}`
                : '—'
            }
          />
          <SummaryRow label="Quantity" value={validQty ? qty.toLocaleString() : '—'} />

          <div className="border-t border-slate-800 pt-3">
            <SummaryRow
              label="Total to deduct"
              value={`₦${chargeCents > 0 ? (chargeCents / 100).toLocaleString() : '0'}`}
              bold
              accent
            />
          </div>

          <div className="border-t border-slate-800 pt-3">
            <SummaryRow
              label="Wallet balance"
              value={`₦${(balanceCents / 100).toLocaleString()}`}
            />
          </div>

          {chargeCents > 0 && !canAfford && (
            <div className="bg-red-950/50 border border-red-900 rounded-md p-3 text-xs text-red-300">
              Insufficient balance.{' '}
              <Link
                href="/dashboard/wallet"
                className="text-blue-400 hover:underline font-semibold"
              >
                Top up now →
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  bold,
  accent,
}: {
  label: string;
  value: string;
  bold?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-slate-400 text-xs">{label}</span>
      <span
        className={`text-right break-all ${bold ? 'font-bold' : 'font-medium'} ${
          accent ? 'text-green-400 text-base' : 'text-white'
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function MyOrdersTab() {
  const { data, isLoading } = useBoostOrders();
  const orders: BoostOrder[] = data?.orders ?? [];

  if (isLoading) {
    return (
      <div className="text-center py-10 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
        Loading your orders...
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <Card className="bg-slate-900 border-slate-800 shadow-none">
        <CardContent className="p-10 text-center text-slate-400">
          You haven't placed any boost orders yet.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {orders.map((o) => (
        <Card key={o.id} className="bg-slate-900 border-slate-800 shadow-none">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div>
                <h3 className="font-bold text-white text-sm">
                  {o.platform} — {o.service_name}
                </h3>
                <p className="text-xs text-slate-500">
                  {new Date(o.created_at).toLocaleString()}
                </p>
              </div>
              <StatusBadge status={o.status} />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-slate-400 mt-3">
              <div>
                <span className="block text-slate-500">Quantity</span>
                <span className="text-white">{o.quantity.toLocaleString()}</span>
              </div>
              <div>
                <span className="block text-slate-500">Amount</span>
                <span className="text-white">
                  ₦{(o.charge_cents / 100).toLocaleString()}
                </span>
              </div>
              <div className="col-span-2">
                <span className="block text-slate-500">Link</span>
                <a
                  href={o.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:underline break-all"
                >
                  {o.link}
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: 'bg-amber-950/60 text-amber-400 border-amber-900',
    COMPLETED: 'bg-green-950/60 text-green-400 border-green-900',
    CANCELED: 'bg-slate-800 text-slate-400 border-slate-700',
    REFUNDED: 'bg-blue-950/60 text-blue-400 border-blue-900',
  };
  return (
    <span
      className={`text-xs font-semibold px-2 py-1 rounded border ${
        styles[status] || styles.CANCELED
      }`}
    >
      {status}
    </span>
  );
}

function SupportRequestModal({ onClose }: { onClose: () => void }) {
  const [platform, setPlatform] = useState('');
  const [details, setDetails] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const requestMutation = useCustomRequest();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await requestMutation.mutateAsync({
        type: 'Boosting',
        platform,
        details,
        whatsappNumber: whatsapp,
      });
      toast.success('Request submitted! Our agent will reach out on WhatsApp shortly.');
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to submit request.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-slate-900 border-slate-800">
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle className="text-white">Request a Custom Boost</CardTitle>
            <CardDescription className="text-slate-400">
              Tell us what you need — a live agent will assist you.
            </CardDescription>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label className="text-slate-300">Platform</Label>
              <Input
                required
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder="e.g., Instagram, TikTok, Twitter"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-300">Boost Details / Requirements</Label>
              <textarea
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="e.g., I need 5,000 real followers on my IG business page within 2 weeks..."
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg p-3 text-sm focus:outline-none focus:border-blue-500 mt-1 min-h-[100px]"
              />
            </div>
            <div>
              <Label className="text-slate-300">Your WhatsApp Number</Label>
              <Input
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+234..."
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
            <Button
              type="submit"
              disabled={requestMutation.isPending}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              {requestMutation.isPending ? 'Submitting...' : 'Submit Request'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}