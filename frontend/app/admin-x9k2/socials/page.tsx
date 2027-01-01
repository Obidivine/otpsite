// frontend/app/admin-x9k2/socials/page.tsx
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

type SocialLog = {
  id: string;
  platform: string;
  title: string;
  price_cents: number;
  prices?: Record<string, number>;
  stock_count: number;
  is_available: boolean;
};

const PLATFORMS = ['all', 'facebook', 'instagram', 'email', 'tiktok', 'textnow', 'others', 'tools'];

function authHeader() {
  const token = localStorage.getItem('admin_token');
  return { Authorization: `Bearer ${token}` };
}

export default function AdminSocialsPage() {
  const qc = useQueryClient();
  const [platform, setPlatform] = useState('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<SocialLog | null>(null);
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin_social_logs', platform, q],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (platform !== 'all') params.set('platform', platform);
      if (q) params.set('q', q);
      const { data } = await api.get(`/api/v1/admin/social-logs?${params.toString()}`, {
        headers: authHeader(),
      });
      return data.logs as SocialLog[];
    },
  });

  const logs = data || [];

  async function toggleAvailable(l: SocialLog) {
    try {
      await api.patch(
        `/api/v1/admin/social-logs/${l.id}`,
        { is_available: !l.is_available },
        { headers: authHeader() }
      );
      toast.success(l.is_available ? 'Hidden from store' : 'Visible in store');
      qc.invalidateQueries({ queryKey: ['admin_social_logs'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Toggle failed.');
    }
  }

  async function handleDelete(l: SocialLog) {
    if (!confirm(`Delete "${l.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/v1/admin/social-logs/${l.id}`, { headers: authHeader() });
      toast.success('Social log deleted.');
      qc.invalidateQueries({ queryKey: ['admin_social_logs'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Delete failed.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Social Logs</h1>
        <Button onClick={() => setCreating(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
          <Plus className="h-4 w-4 mr-1" /> Add Log
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label className="text-slate-400 text-xs">Platform</Label>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="mt-1 bg-slate-900 border border-slate-700 text-white rounded px-3 py-2 text-sm"
          >
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>{p === 'all' ? 'All Platforms' : p}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search title..."
              className="pl-9 bg-slate-900 border-slate-700 text-white"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="text-slate-400 py-10 text-center">
          <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
          Loading social logs...
        </div>
      ) : logs.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-8 text-center text-slate-500">
            No social logs found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {logs.map((l) => (
            <Card key={l.id} className="bg-slate-900 border-slate-800">
              <CardContent className="p-4 flex gap-3 items-start">
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{l.title}</p>
                      <p className="text-xs text-slate-500">
                        <span className="uppercase text-[10px] bg-slate-800 px-1.5 py-0.5 rounded mr-1">{l.platform}</span>
                        {l.stock_count} in stock
                      </p>
                    </div>
                    <div className="text-right whitespace-nowrap">
                      <p className="text-sm font-bold text-white">₦{(l.price_cents / 100).toLocaleString()}</p>
                      <div className="text-[10px] text-slate-500 space-x-2">
                        {l.prices?.USD != null && <span>${(l.prices.USD / 100).toFixed(2)}</span>}
                        {l.prices?.EUR != null && <span>€{(l.prices.EUR / 100).toFixed(2)}</span>}
                      </div>
                    </div>
                  </div>
                  {!l.is_available && (
                    <span className="inline-block mt-2 text-[10px] px-1.5 py-0.5 rounded bg-red-950/60 text-red-400 border border-red-900">
                      Hidden
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1 ml-2">
                  <Button size="sm" onClick={() => setEditing(l)} className="bg-slate-800 hover:bg-slate-700 text-white h-7 text-xs">Edit</Button>
                  <Button
                    size="sm"
                    onClick={() => toggleAvailable(l)}
                    className={`h-7 text-xs ${
                      l.is_available ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    {l.is_available ? 'Hide' : 'Show'}
                  </Button>
                  <Button size="sm" onClick={() => handleDelete(l)} className="h-7 text-xs bg-red-950/60 hover:bg-red-900 text-red-300">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {(creating || editing) && (
        <SocialLogFormModal
          log={editing}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['admin_social_logs'] });
            setCreating(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function SocialLogFormModal({
  log,
  onClose,
  onSaved,
}: {
  log: SocialLog | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);

  const [platform, setPlatform] = useState(log?.platform || 'facebook');
  const [title, setTitle] = useState(log?.title || '');
  const [stockCount, setStockCount] = useState(log ? String(log.stock_count) : '10');
  const [priceNgn, setPriceNgn] = useState(log ? String(log.price_cents / 100) : '');
  const [priceUsd, setPriceUsd] = useState(log?.prices?.USD != null ? String(log.prices.USD / 100) : '');
  const [priceEur, setPriceEur] = useState(log?.prices?.EUR != null ? String(log.prices.EUR / 100) : '');
  const [isAvailable, setIsAvailable] = useState(log?.is_available ?? true);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const ngnCents = Math.round(parseFloat(priceNgn || '0') * 100);
    const prices: Record<string, number> = { NGN: ngnCents };
    if (priceUsd.trim() !== '') prices.USD = Math.round(parseFloat(priceUsd) * 100);
    if (priceEur.trim() !== '') prices.EUR = Math.round(parseFloat(priceEur) * 100);

    const payload = {
      platform,
      title,
      price_cents: ngnCents,
      prices,
      stock_count: parseInt(stockCount, 10) || 0,
      is_available: isAvailable,
    };

    try {
      if (log) {
        await api.patch(`/api/v1/admin/social-logs/${log.id}`, payload, { headers: authHeader() });
        toast.success('Social log updated.');
      } else {
        await api.post('/api/v1/admin/social-logs', payload, { headers: authHeader() });
        toast.success('Social log created.');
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
          <h2 className="text-lg font-bold text-white">{log ? 'Edit Social Log' : 'Add Social Log'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-3 text-sm">
          <div>
            <Label className="text-slate-300">Platform *</Label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm"
            >
              {PLATFORMS.filter((p) => p !== 'all').map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <Label className="text-slate-300">Title *</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Facebook USA Aged 2022" className="bg-slate-950 border-slate-700 text-white mt-1" />
          </div>

          <div>
            <Label className="text-slate-300">Stock</Label>
            <Input type="number" value={stockCount} onChange={(e) => setStockCount(e.target.value)} className="bg-slate-950 border-slate-700 text-white mt-1" />
          </div>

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
              {saving ? 'Saving...' : log ? 'Save Changes' : 'Create Log'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}