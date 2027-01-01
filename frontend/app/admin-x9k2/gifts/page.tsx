// frontend/app/admin-x9k2/gifts/page.tsx
'use client';

import { useState, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Plus, X, Upload } from 'lucide-react';
import { toast } from 'sonner';

const TIERS = [
  { value: 'same_day', label: 'Same Day Delivery' },
  { value: '2_3_days', label: '2–3 Days Delivery' },
  { value: 'worldwide_8_10_days', label: 'Worldwide (8–10 Days)' },
];

type GiftProduct = {
  id: number;
  name: string;
  description: string | null;
  image_url: string;
  price_cents: number;
  prices?: Record<string, number>;
  stock_count: number;
  tier: string;
  is_available: boolean;
  allows_letter: boolean;
  requires_upload: boolean;
  requires_description: boolean;
  custom_only_qty_one: boolean;
  non_us_surcharge_cents: number;
  tracking_delay_days: number;
};

export default function AdminGiftsPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<GiftProduct | null>(null);
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin_gift_products'],
    queryFn: async () => {
      const token = localStorage.getItem('admin_token');
      const { data } = await api.get('/api/v1/admin/gift-products', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.gifts as GiftProduct[];
    },
  });

  const gifts = data || [];

  async function toggleAvailability(g: GiftProduct) {
    try {
      const token = localStorage.getItem('admin_token');
      await api.patch(
        `/api/v1/admin/gift-products/${g.id}`,
        { is_available: !g.is_available },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(g.is_available ? 'Hidden from store' : 'Visible in store');
      qc.invalidateQueries({ queryKey: ['admin_gift_products'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Toggle failed.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Gift Products</h1>
        <Button
          onClick={() => setCreating(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="h-4 w-4 mr-1" /> Add Gift
        </Button>
      </div>

      {isLoading ? (
        <div className="text-slate-400 py-10 text-center">
          <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
          Loading gifts...
        </div>
      ) : gifts.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-8 text-center text-slate-500">
            No gifts yet. Click "Add Gift" to create the first one.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {gifts.map((g) => (
            <Card key={g.id} className="bg-slate-900 border-slate-800">
              <CardContent className="p-4 flex gap-3">
                <div className="w-16 h-16 rounded overflow-hidden bg-slate-800 flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.image_url} alt={g.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{g.name}</p>
                      <p className="text-xs text-slate-500">{TIERS.find((t) => t.value === g.tier)?.label || g.tier}</p>
                    </div>
                    <div className="text-right whitespace-nowrap">
                      <p className="text-sm font-bold text-white">
                        ₦{(g.price_cents / 100).toLocaleString()}
                      </p>
                      <div className="text-[10px] text-slate-500 space-x-2">
                        {g.prices?.USD != null && (
                          <span>${(g.prices.USD / 100).toFixed(2)}</span>
                        )}
                        {g.prices?.EUR != null && (
                          <span>€{(g.prices.EUR / 100).toFixed(2)}</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">{g.stock_count} stock</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {!g.is_available && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-950/60 text-red-400 border border-red-900">
                        Hidden
                      </span>
                    )}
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
                </div>
                <div className="flex flex-col gap-1 ml-2">
                  <Button
                    size="sm"
                    onClick={() => setEditing(g)}
                    className="bg-slate-800 hover:bg-slate-700 text-white h-7 text-xs"
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => toggleAvailability(g)}
                    className={`h-7 text-xs ${
                      g.is_available
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                        : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    {g.is_available ? 'Hide' : 'Show'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {(creating || editing) && (
        <GiftFormModal
          gift={editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['admin_gift_products'] });
            setCreating(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function GiftFormModal({
  gift,
  onClose,
  onSaved,
}: {
  gift: GiftProduct | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState(gift?.name || '');
  const [description, setDescription] = useState(gift?.description || '');
  const [imageUrl, setImageUrl] = useState(gift?.image_url || '');
  const [priceNgn, setPriceNgn] = useState(gift ? String(gift.price_cents / 100) : '');
  const [priceUsd, setPriceUsd] = useState(
    gift?.prices?.USD != null ? String(gift.prices.USD / 100) : ''
  );
  const [priceEur, setPriceEur] = useState(
    gift?.prices?.EUR != null ? String(gift.prices.EUR / 100) : ''
  );
  const [stock, setStock] = useState(gift ? String(gift.stock_count) : '10');
  const [tier, setTier] = useState(gift?.tier || '2_3_days');
  const [allowsLetter, setAllowsLetter] = useState(gift?.allows_letter ?? false);
  const [requiresUpload, setRequiresUpload] = useState(gift?.requires_upload ?? false);
  const [requiresDescription, setRequiresDescription] = useState(gift?.requires_description ?? false);
  const [customOnlyOne, setCustomOnlyOne] = useState(gift?.custom_only_qty_one ?? false);
  const [surchargeNgn, setSurchargeNgn] = useState(
    gift ? String(gift.non_us_surcharge_cents / 100) : '0'
  );
  const [trackingDelay, setTrackingDelay] = useState(
    gift ? String(gift.tracking_delay_days) : '0'
  );

  async function handleImageUpload(file: File) {
    setUploading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const formData = new FormData();
      formData.append('image', file);
      const { data } = await api.post('/api/v1/admin/upload-image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });
      setImageUrl(data.url);
      toast.success('Image uploaded.');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const ngnCents = Math.round(parseFloat(priceNgn || '0') * 100);
    const prices: Record<string, number> = { NGN: ngnCents };
    if (priceUsd.trim() !== '') {
      prices.USD = Math.round(parseFloat(priceUsd) * 100);
    }
    if (priceEur.trim() !== '') {
      prices.EUR = Math.round(parseFloat(priceEur) * 100);
    }

    const payload = {
      name,
      description: description || null,
      image_url: imageUrl,
      price_cents: ngnCents,
      prices,
      stock_count: parseInt(stock, 10) || 0,
      tier,
      allows_letter: allowsLetter,
      requires_upload: requiresUpload,
      requires_description: requiresDescription,
      custom_only_qty_one: customOnlyOne,
      non_us_surcharge_cents: Math.round(parseFloat(surchargeNgn || '0') * 100),
      tracking_delay_days: parseInt(trackingDelay, 10) || 0,
    };

    try {
      const token = localStorage.getItem('admin_token');
      if (gift) {
        await api.patch(`/api/v1/admin/gift-products/${gift.id}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Gift updated.');
      } else {
        await api.post('/api/v1/admin/gift-products', payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Gift created.');
      }
      onSaved();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <Card className="w-full max-w-lg bg-slate-900 border-slate-800 my-8">
        <div className="p-5 border-b border-slate-800 flex items-start justify-between">
          <h2 className="text-lg font-bold text-white">
            {gift ? 'Edit Gift' : 'Add Gift'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-3 text-sm">
          <div>
            <Label className="text-slate-300">Name *</Label>
            <Input required value={name} onChange={(e) => setName(e.target.value)}
              className="bg-slate-950 border-slate-700 text-white mt-1" />
          </div>

          <div>
            <Label className="text-slate-300">Description</Label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 mt-1 text-sm min-h-[60px]" />
          </div>

          <div>
            <Label className="text-slate-300">Image *</Label>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImageUpload(f);
              }}
              className="hidden"
            />
            <div className="mt-1 flex items-center gap-3">
              {imageUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={imageUrl} alt="" className="w-16 h-16 rounded object-cover bg-slate-800" />
              )}
              <Button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="bg-slate-800 hover:bg-slate-700 text-white"
                disabled={uploading}
              >
                <Upload className="h-4 w-4 mr-1" />
                {uploading ? 'Uploading...' : imageUrl ? 'Replace' : 'Upload'}
              </Button>
            </div>
            {!imageUrl && (
              <p className="text-xs text-slate-500 mt-1">Or paste an image URL:</p>
            )}
            {!imageUrl && (
              <Input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/gifts/example.jpg"
                className="bg-slate-950 border-slate-700 text-white mt-1 text-xs"
              />
            )}
          </div>

          {/* 3-currency pricing */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-slate-300">Price (₦) *</Label>
              <Input type="number" step="0.01" required value={priceNgn}
                onChange={(e) => setPriceNgn(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
            <div>
              <Label className="text-slate-300">Price ($)</Label>
              <Input type="number" step="0.01" value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                placeholder="FX fallback"
                className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
            <div>
              <Label className="text-slate-300">Price (€)</Label>
              <Input type="number" step="0.01" value={priceEur}
                onChange={(e) => setPriceEur(e.target.value)}
                placeholder="FX fallback"
                className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 -mt-1">
            USD/EUR are optional. Leave blank to auto-convert from NGN using current FX.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-slate-300">Stock</Label>
              <Input type="number" value={stock} onChange={(e) => setStock(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
            <div>
              <Label className="text-slate-300">Tracking Delay (days)</Label>
              <Input type="number" value={trackingDelay}
                onChange={(e) => setTrackingDelay(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
          </div>

          <div>
            <Label className="text-slate-300">Delivery Tier *</Label>
            <select value={tier} onChange={(e) => setTier(e.target.value)}
              className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm">
              {TIERS.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <Label className="text-slate-300">Non-US Surcharge (₦)</Label>
            <Input type="number" step="0.01" value={surchargeNgn}
              onChange={(e) => setSurchargeNgn(e.target.value)}
              className="bg-slate-950 border-slate-700 text-white mt-1" />
          </div>

          <div className="space-y-2 pt-2">
            <Toggle checked={allowsLetter} onChange={setAllowsLetter} label="Allows personal letter (max 100 words)" />
            <Toggle checked={requiresUpload} onChange={setRequiresUpload} label="Requires image upload from user" />
            <Toggle checked={requiresDescription} onChange={setRequiresDescription} label="Requires custom description" />
            <Toggle checked={customOnlyOne} onChange={setCustomOnlyOne} label="Quantity locked to 1 (custom item)" />
          </div>

          <div className="flex gap-3 pt-3">
            <Button type="button" variant="outline" onClick={onClose}
              className="flex-1 border-slate-700 text-slate-300">Cancel</Button>
            <Button type="submit" disabled={saving}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
              {saving ? 'Saving...' : gift ? 'Save Changes' : 'Create Gift'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-blue-500"
      />
      {label}
    </label>
  );
}