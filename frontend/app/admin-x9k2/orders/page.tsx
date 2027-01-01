'use client';

import { useState, Suspense } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const SYMBOLS: Record<string, string> = { NGN: '₦', USD: '$', EUR: '€' };
function money(amountCents: number, currency?: string) {
  const cur = (currency || 'NGN').toUpperCase();
  const sym = SYMBOLS[cur] || '₦';
  return `${sym}${(amountCents / 100).toLocaleString()}`;
}

function OrdersInner() {
  const searchParams = useSearchParams();
  const qc = useQueryClient();

  const [type, setType] = useState(searchParams.get('type') || 'all');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [selected, setSelected] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin_orders', type, status],
    queryFn: async () => {
      const token = localStorage.getItem('admin_token');
      const params = new URLSearchParams();
      if (type && type !== 'all') params.set('type', type);
      if (status && status !== 'all') params.set('status', status);
      params.set('limit', '50');
      const { data } = await api.get(`/api/v1/admin/orders?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.orders;
    },
    refetchInterval: 30000,
  });

  const orders = data || [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-white">Orders</h1>

      <div className="flex flex-wrap gap-3">
        <div>
          <Label className="text-slate-400 text-xs">Type</Label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="mt-1 bg-slate-900 border border-slate-700 text-white rounded px-3 py-2 text-sm"
          >
            <option value="all">All</option>
            <option value="gift">Gift</option>
            <option value="boost">Boost</option>
            <option value="product">Product</option>
          </select>
        </div>
        <div>
          <Label className="text-slate-400 text-xs">Status</Label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="mt-1 bg-slate-900 border border-slate-700 text-white rounded px-3 py-2 text-sm"
          >
            <option value="all">All</option>
            <option value="PENDING">PENDING</option>
            <option value="IN_TRANSIT">IN_TRANSIT</option>
            <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
            <option value="DELIVERED">DELIVERED</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="CANCELED">CANCELED</option>
            <option value="REFUNDED">REFUNDED</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="text-slate-400 py-10 text-center">
          <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
          Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-8 text-center text-slate-500">
            No orders match this filter.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {orders.map((o: any) => (
            <Card
              key={`${o.kind}-${o.id}`}
              className="bg-slate-900 border-slate-800 hover:border-slate-700 cursor-pointer"
              onClick={() => setSelected(o)}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-sm text-white">
                    <span className="uppercase text-xs text-slate-500 mr-2">{o.kind}</span>
                    {o.item_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {o.user_email} · {o.reference} ·{' '}
                    {new Date(o.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="text-right whitespace-nowrap">
                  <p className="text-sm font-bold text-white">
                    {money(o.amount_cents, o.currency)}
                  </p>
                  <p className="text-xs text-slate-400">{o.status}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selected && (
        <OrderDetailModal
          order={selected}
          onClose={() => setSelected(null)}
          onUpdated={() => {
            qc.invalidateQueries({ queryKey: ['admin_orders'] });
            qc.invalidateQueries({ queryKey: ['admin_stats'] });
            setSelected(null);
          }}
        />
      )}
    </div>
  );
}

function OrderDetailModal({
  order,
  onClose,
  onUpdated,
}: {
  order: any;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const isGift = order.kind === 'gift';
  const isBoost = order.kind === 'boost';
  const isProduct = order.kind === 'product';

  const [status, setStatus] = useState(order.status);
  const [providerName, setProviderName] = useState('');
  const [providerOrderId, setProviderOrderId] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const statusOptions = isGift
    ? ['PENDING', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELED']
    : isBoost
    ? ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELED', 'REFUNDED']
    : ['PENDING', 'COMPLETED', 'CANCELED'];

  async function handleSave() {
    setSaving(true);
    try {
      const token = localStorage.getItem('admin_token');
      if (isGift) {
        await api.patch(
          `/api/v1/admin/orders/gift/${order.id}`,
          {
            status,
            provider_name: providerName || undefined,
            provider_order_id: providerOrderId || undefined,
            provider_tracking_number: trackingNumber || undefined,
            provider_tracking_url: trackingUrl || undefined,
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } else if (isBoost) {
        await api.patch(
          `/api/v1/admin/orders/boost/${order.id}`,
          { status },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
      toast.success('Updated.');
      onUpdated();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Update failed.');
    } finally {
      setSaving(false);
    }
  }

  async function copyForPartner() {
    const amountDisplay = money(order.amount_cents, order.currency);
    const text = `GIFT ORDER ${order.reference}
Gift: ${order.item_name} × ${order.quantity || 1}
Amount paid: ${amountDisplay}

Recipient: ${order.recipient_name || '—'} (${order.recipient_phone || 'no phone'})
Address: ${order.address_line1 || ''}${order.address_line2 ? ', ' + order.address_line2 : ''}, ${order.city || ''}, ${order.state_code || ''} ${order.postal_code || ''}, ${order.country || ''}
${order.letter_text ? '💌 Letter: ' + order.letter_text + '\n' : ''}${order.custom_image_url ? '📷 Image: ' + order.custom_image_url + '\n' : ''}${order.custom_description ? '📝 Custom: ' + order.custom_description + '\n' : ''}
User: ${order.user_email}`;
    await navigator.clipboard.writeText(text);
    toast.success('Copied for partner.');
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <Card className="w-full max-w-lg bg-slate-900 border-slate-800 my-8">
        <div className="p-5 border-b border-slate-800 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">{order.item_name}</h2>
            <p className="text-xs text-slate-500">
              {order.reference} · {order.kind}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          <div>
            <p className="text-slate-400">User</p>
            <p className="text-white">{order.user_email || '—'}</p>
          </div>
          <div>
            <p className="text-slate-400">Amount</p>
            <p className="text-white font-bold">
              {money(order.amount_cents, order.currency)}
            </p>
          </div>

          {isGift && (
            <>
              <div>
                <p className="text-slate-400">Recipient</p>
                <p className="text-white">
                  {order.recipient_name || '—'} · {order.recipient_phone || 'no phone'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Address</p>
                <p className="text-white whitespace-pre-line">
                  {order.address_line1}
                  {order.address_line2 ? `, ${order.address_line2}` : ''}
                  {`\n${order.city || ''}, ${order.state_code || ''} ${order.postal_code || ''}\n${order.country || ''}`}
                </p>
              </div>
              {order.letter_text && (
                <div>
                  <p className="text-slate-400">Letter</p>
                  <p className="text-white whitespace-pre-wrap">{order.letter_text}</p>
                </div>
              )}
              {order.custom_description && (
                <div>
                  <p className="text-slate-400">Custom description</p>
                  <p className="text-white whitespace-pre-wrap">{order.custom_description}</p>
                </div>
              )}
              {order.custom_image_url && (
                <div>
                  <p className="text-slate-400">Uploaded image</p>
                  <a
                    href={order.custom_image_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:underline break-all"
                  >
                    {order.custom_image_url}
                  </a>
                </div>
              )}
            </>
          )}

          {isBoost && order.link && (
            <div>
              <p className="text-slate-400">Target link</p>
              <a
                href={order.link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:underline break-all"
              >
                {order.link}
              </a>
            </div>
          )}

          {isProduct && (
            <div>
              <p className="text-slate-400">Delivery email</p>
              <p className="text-white">{order.address_line1}</p>
            </div>
          )}

          <div className="border-t border-slate-800 pt-4 space-y-3">
            <div>
              <Label className="text-slate-300">New Status</Label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm"
              >
                {statusOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {isGift && (
              <>
                <div>
                  <Label className="text-slate-300">Provider Name (optional)</Label>
                  <Input
                    value={providerName}
                    onChange={(e) => setProviderName(e.target.value)}
                    placeholder="Amazon / Partner / etc"
                    className="bg-slate-950 border-slate-700 text-white mt-1"
                  />
                </div>
                <div>
                  <Label className="text-slate-300">Provider Order ID (optional)</Label>
                  <Input
                    value={providerOrderId}
                    onChange={(e) => setProviderOrderId(e.target.value)}
                    className="bg-slate-950 border-slate-700 text-white mt-1"
                  />
                </div>
                <div>
                  <Label className="text-slate-300">Tracking Number (optional)</Label>
                  <Input
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className="bg-slate-950 border-slate-700 text-white mt-1"
                  />
                </div>
                <div>
                  <Label className="text-slate-300">Tracking URL (optional)</Label>
                  <Input
                    value={trackingUrl}
                    onChange={(e) => setTrackingUrl(e.target.value)}
                    className="bg-slate-950 border-slate-700 text-white mt-1"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            {isGift && (
              <Button
                type="button"
                onClick={copyForPartner}
                variant="outline"
                className="flex-1 border-slate-700 text-slate-300"
              >
                Copy for partner
              </Button>
            )}
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="text-slate-400 py-10 text-center">Loading orders...</div>
      }
    >
      <OrdersInner />
    </Suspense>
  );
}