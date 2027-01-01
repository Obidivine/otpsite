// frontend/app/admin-x9k2/products/page.tsx
'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Plus, X, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

type Product = {
  id: string;
  category: 'VPN' | 'rentals';
  name: string;
  description: string | null;
  brand: string | null;
  duration: string | null;
  price_cents: number;
  prices?: Record<string, number>;
  is_available: boolean;
};

function authHeader() {
  const token = localStorage.getItem('admin_token');
  return { Authorization: `Bearer ${token}` };
}

function parseCountryId(desc: string | null): string {
  if (!desc) return '';
  const m = /countryId:(\d+)/i.exec(desc);
  return m ? m[1] : '';
}

export default function AdminProductsPage() {
  const qc = useQueryClient();
  const [category, setCategory] = useState<'all' | 'VPN' | 'rentals'>('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin_products', category, q],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category !== 'all') params.set('category', category);
      if (q) params.set('q', q);
      const { data } = await api.get(`/api/v1/admin/products?${params.toString()}`, {
        headers: authHeader(),
      });
      return data.products as Product[];
    },
  });

  const products = data || [];

  async function toggleAvailable(p: Product) {
    try {
      await api.patch(
        `/api/v1/admin/products/${p.id}`,
        { is_available: !p.is_available },
        { headers: authHeader() }
      );
      toast.success(p.is_available ? 'Hidden from store' : 'Visible in store');
      qc.invalidateQueries({ queryKey: ['admin_products'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Toggle failed.');
    }
  }

  async function handleDelete(p: Product) {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/v1/admin/products/${p.id}`, { headers: authHeader() });
      toast.success('Product deleted.');
      qc.invalidateQueries({ queryKey: ['admin_products'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Delete failed.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Products (VPN & Rentals)</h1>
        <Button onClick={() => setCreating(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
          <Plus className="h-4 w-4 mr-1" /> Add Product
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1">
          {(['all', 'VPN', 'rentals'] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                category === c ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {c === 'all' ? 'All' : c === 'VPN' ? 'VPN' : 'Rentals'}
            </button>
          ))}
        </div>
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or brand..."
              className="pl-9 bg-slate-900 border-slate-700 text-white"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="text-slate-400 py-10 text-center">
          <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-8 text-center text-slate-500">
            No products found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {products.map((p) => (
            <Card key={p.id} className="bg-slate-900 border-slate-800">
              <CardContent className="p-4 flex gap-3 items-start">
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        <span className="uppercase text-[10px] bg-slate-800 px-1.5 py-0.5 rounded mr-1">{p.category}</span>
                        {p.brand || '—'}
                        {p.duration ? ` · ${p.duration}` : ''}
                        {p.category === 'rentals' && p.description?.startsWith('countryId:') ? ` · ${p.description}` : ''}
                      </p>
                    </div>
                    <div className="text-right whitespace-nowrap">
                      <p className="text-sm font-bold text-white">₦{(p.price_cents / 100).toLocaleString()}</p>
                      <div className="text-[10px] text-slate-500 space-x-2">
                        {p.prices?.USD != null && <span>${(p.prices.USD / 100).toFixed(2)}</span>}
                        {p.prices?.EUR != null && <span>€{(p.prices.EUR / 100).toFixed(2)}</span>}
                      </div>
                    </div>
                  </div>
                  {!p.is_available && (
                    <span className="inline-block mt-2 text-[10px] px-1.5 py-0.5 rounded bg-red-950/60 text-red-400 border border-red-900">
                      Hidden
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1 ml-2">
                  <Button size="sm" onClick={() => setEditing(p)} className="bg-slate-800 hover:bg-slate-700 text-white h-7 text-xs">
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => toggleAvailable(p)}
                    className={`h-7 text-xs ${
                      p.is_available ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    {p.is_available ? 'Hide' : 'Show'}
                  </Button>
                  <Button size="sm" onClick={() => handleDelete(p)} className="h-7 text-xs bg-red-950/60 hover:bg-red-900 text-red-300">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {(creating || editing) && (
        <ProductFormModal
          product={editing}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['admin_products'] });
            setCreating(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function ProductFormModal({
  product,
  onClose,
  onSaved,
}: {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);

  const [category, setCategory] = useState<'VPN' | 'rentals'>(product?.category || 'VPN');
  const [name, setName] = useState(product?.name || '');
  const [brand, setBrand] = useState(product?.brand || '');
  const [duration, setDuration] = useState(product?.duration || '');
  const [description, setDescription] = useState(
    product?.category === 'rentals' ? '' : product?.description || ''
  );
  const [countryId, setCountryId] = useState(
    product?.category === 'rentals' ? parseCountryId(product?.description || null) : ''
  );
  const [priceNgn, setPriceNgn] = useState(product ? String(product.price_cents / 100) : '');
  const [priceUsd, setPriceUsd] = useState(
    product?.prices?.USD != null ? String(product.prices.USD / 100) : ''
  );
  const [priceEur, setPriceEur] = useState(
    product?.prices?.EUR != null ? String(product.prices.EUR / 100) : ''
  );
  const [isAvailable, setIsAvailable] = useState(product?.is_available ?? true);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const ngnCents = Math.round(parseFloat(priceNgn || '0') * 100);
    const prices: Record<string, number> = { NGN: ngnCents };
    if (priceUsd.trim() !== '') prices.USD = Math.round(parseFloat(priceUsd) * 100);
    if (priceEur.trim() !== '') prices.EUR = Math.round(parseFloat(priceEur) * 100);

    // For rentals, description is derived from countryId
    const finalDescription =
      category === 'rentals'
        ? countryId.trim()
          ? `countryId:${countryId.trim()}`
          : null
        : description || null;

    const payload = {
      category,
      name,
      description: finalDescription,
      brand: brand || null,
      duration: duration || null,
      price_cents: ngnCents,
      prices,
      is_available: isAvailable,
    };

    try {
      if (product) {
        await api.patch(`/api/v1/admin/products/${product.id}`, payload, { headers: authHeader() });
        toast.success('Product updated.');
      } else {
        await api.post('/api/v1/admin/products', payload, { headers: authHeader() });
        toast.success('Product created.');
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
          <h2 className="text-lg font-bold text-white">{product ? 'Edit Product' : 'Add Product'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-3 text-sm">
          <div>
            <Label className="text-slate-300">Category *</Label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'VPN' | 'rentals')}
              className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm"
            >
              <option value="VPN">VPN</option>
              <option value="rentals">Rentals (Long-term numbers)</option>
            </select>
          </div>

          <div>
            <Label className="text-slate-300">Name *</Label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} className="bg-slate-950 border-slate-700 text-white mt-1" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-slate-300">Brand</Label>
              <Input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder={category === 'VPN' ? 'NordVPN' : 'USA (Provider 1)'} className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
            <div>
              <Label className="text-slate-300">Duration</Label>
              <Input value={duration} onChange={(e) => setDuration(e.target.value)} placeholder={category === 'VPN' ? '7 Days' : '30'} className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
          </div>

          {category === 'rentals' ? (
            <div>
              <Label className="text-slate-300">Country ID *</Label>
              <Input required value={countryId} onChange={(e) => setCountryId(e.target.value)} placeholder="e.g., 11" className="bg-slate-950 border-slate-700 text-white mt-1" />
              <p className="text-[11px] text-slate-500 mt-1">Will be stored as <code>countryId:N</code> in description.</p>
            </div>
          ) : (
            <div>
              <Label className="text-slate-300">Description</Label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 mt-1 text-sm min-h-[60px]" />
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-slate-300">Price (₦) *</Label>
              <Input type="number" step="0.01" required value={priceNgn} onChange={(e) => setPriceNgn(e.target.value)} className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
            <div>
              <Label className="text-slate-300">Price ($)</Label>
              <Input type="number" step="0.01" value={priceUsd} onChange={(e) => setPriceUsd(e.target.value)} placeholder="FX fallback" className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
            <div>
              <Label className="text-slate-300">Price (€)</Label>
              <Input type="number" step="0.01" value={priceEur} onChange={(e) => setPriceEur(e.target.value)} placeholder="FX fallback" className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 -mt-1">USD/EUR are optional. Leave blank to auto-convert from NGN using current FX.</p>

          <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 pt-1">
            <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} className="accent-blue-500" />
            Visible in store (available)
          </label>

          <div className="flex gap-3 pt-3">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1 border-slate-700 text-slate-300">Cancel</Button>
            <Button type="submit" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
              {saving ? 'Saving...' : product ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}