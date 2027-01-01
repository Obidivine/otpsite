// frontend/app/admin-x9k2/boost/page.tsx
'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Plus, X, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

type BoostService = {
  id: number;
  platform: string;
  service_name: string;
  rate_per_1000_cents: number;
  prices: Record<string, number>;
  min_qty: number;
  max_qty: number;
  is_active: boolean;
};

function authHeader() {
  const token = localStorage.getItem('admin_token');
  return { Authorization: `Bearer ${token}` };
}

export default function AdminBoostPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<BoostService | null>(null);
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin_boost_services'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/admin/boost-services', {
        headers: authHeader(),
      });
      return data.services as BoostService[];
    },
  });

  const services = data || [];

  async function toggleActive(s: BoostService) {
    try {
      await api.patch(
        `/api/v1/admin/boost-services/${s.id}`,
        { is_active: !s.is_active },
        { headers: authHeader() }
      );
      toast.success(s.is_active ? 'Service hidden from store' : 'Service visible in store');
      qc.invalidateQueries({ queryKey: ['admin_boost_services'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Toggle failed.');
    }
  }

  async function handleDelete(s: BoostService) {
    if (!confirm(`Delete "${s.platform} — ${s.service_name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/v1/admin/boost-services/${s.id}`, {
        headers: authHeader(),
      });
      toast.success('Service deleted.');
      qc.invalidateQueries({ queryKey: ['admin_boost_services'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Delete failed.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Boost Services</h1>
        <Button
          onClick={() => setCreating(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="h-4 w-4 mr-1" /> Add Service
        </Button>
      </div>

      {isLoading ? (
        <div className="text-slate-400 py-10 text-center">
          <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
          Loading boost services...
        </div>
      ) : services.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-8 text-center text-slate-500">
            No boost services yet. Click "Add Service" to create the first one.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {services.map((s) => (
            <Card key={s.id} className="bg-slate-900 border-slate-800">
              <CardContent className="p-4 flex gap-3 items-start">
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {s.platform} — {s.service_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        Qty: {s.min_qty.toLocaleString()} – {s.max_qty.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right whitespace-nowrap">
                      <p className="text-sm font-bold text-white">
                        ₦{(s.rate_per_1000_cents / 100).toLocaleString()}/1K
                      </p>
                      <div className="text-[10px] text-slate-500 space-x-2">
                        {s.prices?.USD != null && (
                          <span>${(s.prices.USD / 100).toFixed(2)}</span>
                        )}
                        {s.prices?.EUR != null && (
                          <span>€{(s.prices.EUR / 100).toFixed(2)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {!s.is_active && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-950/60 text-red-400 border border-red-900">
                        Hidden
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-1 ml-2">
                  <Button
                    size="sm"
                    onClick={() => setEditing(s)}
                    className="bg-slate-800 hover:bg-slate-700 text-white h-7 text-xs"
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => toggleActive(s)}
                    className={`h-7 text-xs ${
                      s.is_active
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                        : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    {s.is_active ? 'Hide' : 'Show'}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleDelete(s)}
                    className="h-7 text-xs bg-red-950/60 hover:bg-red-900 text-red-300"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {(creating || editing) && (
        <BoostFormModal
          service={editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['admin_boost_services'] });
            setCreating(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function BoostFormModal({
  service,
  onClose,
  onSaved,
}: {
  service: BoostService | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);

  const [platform, setPlatform] = useState(service?.platform || '');
  const [serviceName, setServiceName] = useState(service?.service_name || '');
  const [rateNgn, setRateNgn] = useState(
    service ? String(service.rate_per_1000_cents / 100) : ''
  );
  const [usdInput, setUsdInput] = useState(
    service?.prices?.USD != null ? String(service.prices.USD / 100) : ''
  );
  const [eurInput, setEurInput] = useState(
    service?.prices?.EUR != null ? String(service.prices.EUR / 100) : ''
  );
  const [minQty, setMinQty] = useState(service ? String(service.min_qty) : '100');
  const [maxQty, setMaxQty] = useState(service ? String(service.max_qty) : '10000');
  const [isActive, setIsActive] = useState(service?.is_active ?? true);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const ngnCents = Math.round(parseFloat(rateNgn || '0') * 100);
    const prices: Record<string, number> = { NGN: ngnCents };
    if (usdInput.trim() !== '') {
      prices.USD = Math.round(parseFloat(usdInput) * 100);
    }
    if (eurInput.trim() !== '') {
      prices.EUR = Math.round(parseFloat(eurInput) * 100);
    }

    const payload = {
      platform,
      service_name: serviceName,
      rate_per_1000_cents: ngnCents,
      prices,
      min_qty: parseInt(minQty, 10) || 1,
      max_qty: parseInt(maxQty, 10) || 1,
      is_active: isActive,
    };

    try {
      if (service) {
        await api.patch(`/api/v1/admin/boost-services/${service.id}`, payload, {
          headers: authHeader(),
        });
        toast.success('Boost service updated.');
      } else {
        await api.post('/api/v1/admin/boost-services', payload, {
          headers: authHeader(),
        });
        toast.success('Boost service created.');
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
            {service ? 'Edit Boost Service' : 'Add Boost Service'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-3 text-sm">
          <div>
            <Label className="text-slate-300">Platform *</Label>
            <Input
              required
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="e.g., Instagram, TikTok"
              className="bg-slate-950 border-slate-700 text-white mt-1"
            />
          </div>

          <div>
            <Label className="text-slate-300">Service Name *</Label>
            <Input
              required
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              placeholder="e.g., Followers, Likes"
              className="bg-slate-950 border-slate-700 text-white mt-1"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-slate-300">NGN / 1K *</Label>
              <Input
                type="number"
                step="0.01"
                required
                value={rateNgn}
                onChange={(e) => setRateNgn(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-300">USD / 1K</Label>
              <Input
                type="number"
                step="0.01"
                value={usdInput}
                onChange={(e) => setUsdInput(e.target.value)}
                placeholder="FX fallback"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-300">EUR / 1K</Label>
              <Input
                type="number"
                step="0.01"
                value={eurInput}
                onChange={(e) => setEurInput(e.target.value)}
                placeholder="FX fallback"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 -mt-1">
            USD/EUR are optional. Leave blank to auto-convert from NGN using current FX.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-slate-300">Min Qty *</Label>
              <Input
                type="number"
                required
                value={minQty}
                onChange={(e) => setMinQty(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-300">Max Qty *</Label>
              <Input
                type="number"
                required
                value={maxQty}
                onChange={(e) => setMaxQty(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 pt-1">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-blue-500"
            />
            Visible in store (active)
          </label>

          <div className="flex gap-3 pt-3">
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
              disabled={saving}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving ? 'Saving...' : service ? 'Save Changes' : 'Create Service'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}