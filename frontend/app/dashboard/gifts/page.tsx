// frontend/app/dashboard/gifts/page.tsx
'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import {
  useGiftCatalog,
  useGiftOrders,
  useCreateGiftOrder,
  useBalance,
} from '@/lib/queries';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Gift, Loader2, X, Upload, Clock, Zap, Globe } from 'lucide-react';
import { toast } from 'sonner';

type GiftItem = {
  id: number;
  name: string;
  description: string | null;
  image_url: string;
  price_cents: number;
  stock_count: number;
  tier: 'same_day' | '2_3_days' | 'worldwide_8_10_days';
  allows_letter: boolean;
  requires_upload: boolean;
  requires_description: boolean;
  custom_only_qty_one: boolean;
  non_us_surcharge_cents: number;
  tracking_delay_days: number;
};

type GiftOrderRow = {
  id: number;
  reference: string;
  gift_name: string;
  gift_image_url: string | null;
  quantity: number;
  total_cents: number;
  status: string;
  city: string;
  state_code: string;
  country: string;
  created_at: string;
  tier: string | null;
};

const TIERS: {
  key: GiftItem['tier'];
  label: string;
  sub: string;
  icon: any;
  color: string;
}[] = [
  {
    key: 'same_day',
    label: 'Same Day Delivery',
    sub: 'USA & Canada only · Arrives today',
    icon: Zap,
    color: 'text-red-400',
  },
  {
    key: '2_3_days',
    label: '2–3 Days Delivery',
    sub: 'USA & Canada (+₦15,000 outside USA)',
    icon: Clock,
    color: 'text-amber-400',
  },
  {
    key: 'worldwide_8_10_days',
    label: 'Worldwide (8–10 Days)',
    sub: 'Ships worldwide · Tracking after 2 days',
    icon: Globe,
    color: 'text-blue-400',
  },
];

const COUNTRIES = [
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'NG', name: 'Nigeria' },
  { code: 'GH', name: 'Ghana' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'AU', name: 'Australia' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'OTHER', name: 'Other Country' },
];

export default function GiftsPage() {
  const [tab, setTab] = useState<'catalog' | 'orders'>('catalog');
  const [selectedGift, setSelectedGift] = useState<GiftItem | null>(null);

  return (
    <ProtectedRoute>
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <Gift className="h-8 w-8 text-pink-500" />
            Gifts & Delivery
          </h1>
          <p className="text-slate-400 mt-1">
            Send curated gifts to loved ones across the US, Canada, and worldwide. We handle sourcing and delivery.
          </p>
        </div>

        <div className="flex gap-2 border-b border-slate-800">
          <button
            onClick={() => setTab('catalog')}
            className={`px-4 py-2 text-sm font-semibold transition-colors ${
              tab === 'catalog'
                ? 'text-white border-b-2 border-pink-500'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Gift Catalog
          </button>
          <button
            onClick={() => setTab('orders')}
            className={`px-4 py-2 text-sm font-semibold transition-colors ${
              tab === 'orders'
                ? 'text-white border-b-2 border-pink-500'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Active Orders
          </button>
        </div>

        {tab === 'catalog' ? (
          <GiftCatalog onSelect={setSelectedGift} />
        ) : (
          <GiftOrdersTab />
        )}

        {selectedGift && (
          <OrderModal gift={selectedGift} onClose={() => setSelectedGift(null)} />
        )}
      </div>
    </ProtectedRoute>
  );
}

function GiftCatalog({ onSelect }: { onSelect: (g: GiftItem) => void }) {
  const { data, isLoading } = useGiftCatalog();
  const gifts: GiftItem[] = data?.gifts ?? [];

  if (isLoading) {
    return (
      <div className="text-center py-10 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
        Loading gifts...
      </div>
    );
  }

  if (gifts.length === 0) {
    return (
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="p-10 text-center text-slate-400">
          No gifts available yet.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-10">
      {TIERS.map((tier) => {
        const tierGifts = gifts.filter((g) => g.tier === tier.key);
        if (tierGifts.length === 0) return null;
        const Icon = tier.icon;
        return (
          <div key={tier.key} className="space-y-4">
            <div className="border-b border-slate-800 pb-2">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Icon className={`h-5 w-5 ${tier.color}`} />
                {tier.label}
              </h2>
              <p className="text-xs text-slate-500 mt-1">{tier.sub}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {tierGifts.map((g) => {
                const priceCents = parseInt(String(g.price_cents), 10);
                const stockCount = parseInt(String(g.stock_count), 10);
                return (
                  <Card
                    key={g.id}
                    className="bg-slate-900 border-slate-800 hover:border-pink-500/50 transition-colors flex flex-col overflow-hidden"
                  >
                    <div className="aspect-[4/3] bg-slate-800 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={g.image_url}
                        alt={g.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <CardContent className="p-4 flex-1 flex flex-col">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="text-sm font-bold text-white line-clamp-2">
                          {g.name}
                        </h3>
                        <span className="text-xs text-slate-500 whitespace-nowrap">
                          {stockCount} in stock
                        </span>
                      </div>
                      {g.description && (
                        <p className="text-xs text-slate-400 line-clamp-2 mb-2">
                          {g.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1 mb-3">
                        {g.allows_letter && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-pink-950/60 text-pink-400 border border-pink-900">
                            💌 Letter
                          </span>
                        )}
                        {g.requires_upload && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-950/60 text-blue-400 border border-blue-900">
                            📷 Upload
                          </span>
                        )}
                      </div>
                      <div className="mt-auto pt-3 border-t border-slate-800 flex items-center justify-between">
                        <span className="text-lg font-bold text-white">
                          ₦{(priceCents / 100).toLocaleString()}
                        </span>
                        <Button
                          onClick={() => onSelect(g)}
                          disabled={stockCount <= 0}
                          className="bg-pink-600 hover:bg-pink-700 text-white font-semibold"
                        >
                          {stockCount <= 0 ? 'Out of stock' : 'Send Gift'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function OrderModal({ gift, onClose }: { gift: GiftItem; onClose: () => void }) {
  const { data: balanceData } = useBalance();
  const createOrder = useCreateGiftOrder();

  const rawBalance =
    (balanceData as any)?.balanceCents ??
    (balanceData as any)?.balance_cents ??
    0;
  const balanceCents = parseInt(String(rawBalance), 10);

  const [quantity, setQuantity] = useState('1');
  const [country, setCountry] = useState('US');
  const [stateCode, setStateCode] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [letterText, setLetterText] = useState('');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const qty = gift.custom_only_qty_one
    ? 1
    : Math.max(1, Math.min(5, parseInt(String(quantity), 10) || 1));

  const giftPriceCents = parseInt(String(gift.price_cents), 10);
  const surcharge =
    gift.tier === '2_3_days' && country.toUpperCase() !== 'US'
      ? parseInt(String(gift.non_us_surcharge_cents), 10) || 1500000
      : 0;
  const totalCents = giftPriceCents * qty + surcharge;
  const canAfford = totalCents > 0 && balanceCents >= totalCents;

  const letterWords = letterText.trim()
    ? letterText.trim().split(/\s+/).filter(Boolean).length
    : 0;
  const letterValid = !gift.allows_letter || letterWords <= 100;

  const uploadValid = !gift.requires_upload || !!customImageUrl;
  const descValid =
    !gift.requires_description || !!customDescription || !!customImageUrl;

  const readyToSubmit =
    !!addressLine1 &&
    !!city &&
    !!stateCode &&
    !!postalCode &&
    uploadValid &&
    descValid &&
    letterValid &&
    canAfford &&
    !createOrder.isPending &&
    !isUploading;

  async function handleImageUpload(file: File) {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const { data } = await api.post('/api/v1/gifts/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCustomImageUrl(data.url);
      toast.success('Image uploaded!');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Image upload failed.');
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!readyToSubmit) return;
    try {
      const res = await createOrder.mutateAsync({
        giftId: gift.id,
        quantity: qty,
        recipientName,
        recipientPhone,
        addressLine1,
        addressLine2,
        city,
        stateCode,
        postalCode,
        country,
        customImageUrl,
        customDescription,
        letterText: gift.allows_letter ? letterText : '',
      });
      toast.success(`Order ${res.reference} placed! Check your email.`);
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to place order.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <Card className="w-full max-w-2xl bg-slate-900 border-slate-800 my-8">
        <div className="p-6 border-b border-slate-800 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Send a Gift</h2>
            <p className="text-sm text-slate-400">{gift.name}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Quantity */}
          <div>
            <Label className="text-slate-300">
              Quantity (1–5)
              {gift.custom_only_qty_one ? ' · locked to 1 for custom' : ''}
            </Label>
            <Input
              type="number"
              min={1}
              max={gift.custom_only_qty_one ? 1 : 5}
              disabled={gift.custom_only_qty_one}
              value={gift.custom_only_qty_one ? 1 : quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="bg-slate-950 border-slate-700 text-white mt-1 disabled:opacity-50"
            />
          </div>

          {/* Recipient info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-slate-300">Recipient Full Name</Label>
              <Input
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Jane Doe"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-300">Recipient Phone (optional)</Label>
              <Input
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="+1 555 123 4567"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
          </div>

          {/* Address */}
          <div>
            <Label className="text-slate-300">Street Address</Label>
            <Input
              required
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              placeholder="123 Main St"
              className="bg-slate-950 border-slate-700 text-white mt-1"
            />
          </div>

          <div>
            <Label className="text-slate-300">Apt / Suite / Unit (optional)</Label>
            <Input
              value={addressLine2}
              onChange={(e) => setAddressLine2(e.target.value)}
              placeholder="Apt 4B"
              className="bg-slate-950 border-slate-700 text-white mt-1"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-slate-300">Country</Label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm focus:outline-none focus:border-pink-500"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
              {gift.tier === 'same_day' && country !== 'US' && country !== 'CA' && (
                <p className="text-xs text-red-400 mt-1">
                  Same Day delivery is only available in USA & Canada.
                </p>
              )}
            </div>

            <div>
              <Label className="text-slate-300">State / Province</Label>
              <Input
                required
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                placeholder="NY / ON"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-slate-300">City</Label>
              <Input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="New York"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-300">Postal / ZIP Code</Label>
              <Input
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="10001"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
          </div>

          {/* Custom Upload */}
          {gift.requires_upload && (
            <div>
              <Label className="text-slate-300">
                Upload Image <span className="text-red-400">*</span>
              </Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageUpload(file);
                }}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="mt-1 border-2 border-dashed border-slate-700 rounded-lg p-6 text-center cursor-pointer hover:border-pink-500/50 transition-colors"
              >
                {isUploading ? (
                  <div className="flex flex-col items-center text-slate-400">
                    <Loader2 className="h-6 w-6 animate-spin mb-2" />
                    Uploading...
                  </div>
                ) : customImageUrl ? (
                  <div className="flex flex-col items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={customImageUrl}
                      alt="Uploaded"
                      className="h-24 w-24 object-cover rounded-lg mb-2"
                    />
                    <p className="text-xs text-green-400">Uploaded! Click to replace</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-slate-400">
                    <Upload className="h-6 w-6 mb-2" />
                    <p className="text-sm">Click to upload JPEG/PNG (max 10MB)</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Custom Description */}
          {gift.requires_description && (
            <div>
              <Label className="text-slate-300">
                Custom Instructions / Description
                {gift.requires_upload && customImageUrl ? ' (optional)' : ' *'}
              </Label>
              <textarea
                value={customDescription}
                onChange={(e) => setCustomDescription(e.target.value)}
                placeholder="e.g., Blue mug with the text 'Happy Birthday Sarah'"
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm mt-1 min-h-[80px] focus:outline-none focus:border-pink-500"
              />
            </div>
          )}

          {/* Letter (only for Same Day & 2-3 Days) */}
          {gift.allows_letter && (
            <div>
              <Label className="text-slate-300">
                Personal Letter (optional · max 100 words)
              </Label>
              <textarea
                value={letterText}
                onChange={(e) => setLetterText(e.target.value)}
                placeholder="Write a message for the card/letter..."
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm mt-1 min-h-[80px] focus:outline-none focus:border-pink-500"
              />
              <p
                className={`text-xs mt-1 ${
                  letterWords > 100 ? 'text-red-400' : 'text-slate-500'
                }`}
              >
                {letterWords}/100 words
              </p>
            </div>
          )}

          {/* Summary Board */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between text-slate-400">
              <span>Gift × {qty}</span>
              <span className="text-white">
                ₦{(giftPriceCents * qty / 100).toLocaleString()}
              </span>
            </div>
            {surcharge > 0 && (
              <div className="flex justify-between text-slate-400">
                <span>Non-US surcharge</span>
                <span className="text-white">
                  ₦{(surcharge / 100).toLocaleString()}
                </span>
              </div>
            )}
            <div className="border-t border-slate-800 pt-2 flex justify-between font-bold">
              <span className="text-white">Total</span>
              <span className="text-green-400">
                ₦{(totalCents / 100).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-xs text-slate-500 pt-1">
              <span>Wallet balance</span>
              <span>₦{(balanceCents / 100).toLocaleString()}</span>
            </div>
            {totalCents > 0 && !canAfford && (
              <div className="bg-red-950/50 border border-red-900 rounded p-2 text-xs text-red-300">
                Insufficient balance.{' '}
                <Link
                  href="/dashboard/wallet"
                  className="text-blue-400 hover:underline font-semibold"
                >
                  Top up →
                </Link>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-slate-700 text-slate-300"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!readyToSubmit}
              className="flex-1 bg-pink-600 hover:bg-pink-700 text-white font-semibold"
            >
              {createOrder.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Placing order...
                </>
              ) : (
                `Pay ₦${totalCents > 0 ? (totalCents / 100).toLocaleString() : '0'}`
              )}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function GiftOrdersTab() {
  const { data, isLoading } = useGiftOrders();
  const orders: GiftOrderRow[] = data?.orders ?? [];

  if (isLoading) {
    return (
      <div className="text-center py-10 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
        Loading your gift orders...
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="p-10 text-center text-slate-400">
          You haven't placed any gift orders yet.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {orders.map((o) => {
        const totalCents = parseInt(String(o.total_cents), 10);
        const qty = parseInt(String(o.quantity), 10);
        return (
          <Card key={o.id} className="bg-slate-900 border-slate-800">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <h3 className="font-bold text-white text-sm">
                    {o.gift_name} × {qty}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {o.reference} · {new Date(o.created_at).toLocaleString()}
                  </p>
                </div>
                <StatusBadge status={o.status} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
                <div>
                  <span className="block text-slate-500">Total</span>
                  <span className="text-white">
                    ₦{(totalCents / 100).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Destination</span>
                  <span className="text-white">
                    {o.city}, {o.state_code}, {o.country}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: 'bg-amber-950/60 text-amber-400 border-amber-900',
    IN_TRANSIT: 'bg-blue-950/60 text-blue-400 border-blue-900',
    OUT_FOR_DELIVERY: 'bg-purple-950/60 text-purple-400 border-purple-900',
    DELIVERED: 'bg-green-950/60 text-green-400 border-green-900',
    CANCELED: 'bg-slate-800 text-slate-400 border-slate-700',
  };
  const label = status.replace(/_/g, ' ');
  return (
    <span
      className={`text-xs font-semibold px-2 py-1 rounded border whitespace-nowrap ${
        styles[status] || styles.CANCELED
      }`}
    >
      {label}
    </span>
  );
}