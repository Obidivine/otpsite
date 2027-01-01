// frontend/app/admin-x9k2/otp/page.tsx
'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Plus, X, Trash2, Search } from 'lucide-react';
import { toast } from 'sonner';

function authHeader() {
  const token = localStorage.getItem('admin_token');
  return { Authorization: `Bearer ${token}` };
}

type Tab = 'pricing' | 'countries' | 'services';

export default function AdminOtpPage() {
  const [tab, setTab] = useState<Tab>('pricing');

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-white">OTP Numbers</h1>

      <div className="flex gap-2 border-b border-slate-800">
        {([
          { k: 'pricing', label: 'Pricing' },
          { k: 'countries', label: 'Countries' },
          { k: 'services', label: 'Services' },
        ] as const).map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k)}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              tab === t.k
                ? 'border-blue-500 text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'pricing' && <PricingTab />}
      {tab === 'countries' && <CountriesTab />}
      {tab === 'services' && <ServicesTab />}
    </div>
  );
}

// ============ PRICING TAB ============

type PricingRow = {
  id: string;
  country_code: string;
  country_name: string;
  flag_emoji: string;
  service_id: string;
  service_name: string;
  price_cents: number;
  prices: Record<string, number>;
  stock_count: number;
  success_rate: number;
  is_available: boolean;
  priority: number;
};

function PricingTab() {
  const qc = useQueryClient();
  const [serviceFilter, setServiceFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [editing, setEditing] = useState<PricingRow | null>(null);
  const [creating, setCreating] = useState(false);

  const { data: servicesData } = useQuery({
    queryKey: ['admin_services'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/admin/services', { headers: authHeader() });
      return data.services as { id: string; name: string }[];
    },
  });

  const { data: countriesData } = useQuery({
    queryKey: ['admin_countries'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/admin/countries', { headers: authHeader() });
      return data.countries as { code: string; name: string; flag_emoji: string }[];
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin_pricing', serviceFilter, countryFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (serviceFilter !== 'all') params.set('service', serviceFilter);
      if (countryFilter !== 'all') params.set('country', countryFilter);
      const { data } = await api.get(`/api/v1/admin/pricing?${params.toString()}`, {
        headers: authHeader(),
      });
      return data.pricing as PricingRow[];
    },
  });

  const rows = data || [];
  const services = servicesData || [];
  const countries = countriesData || [];

  async function toggleAvailable(r: PricingRow) {
    try {
      await api.patch(
        `/api/v1/admin/pricing/${r.id}`,
        { is_available: !r.is_available },
        { headers: authHeader() }
      );
      toast.success(r.is_available ? 'Hidden from store' : 'Visible in store');
      qc.invalidateQueries({ queryKey: ['admin_pricing'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Toggle failed.');
    }
  }

  async function handleDelete(r: PricingRow) {
    if (!confirm(`Delete pricing for ${r.country_name} / ${r.service_id}?`)) return;
    try {
      await api.delete(`/api/v1/admin/pricing/${r.id}`, { headers: authHeader() });
      toast.success('Deleted.');
      qc.invalidateQueries({ queryKey: ['admin_pricing'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Delete failed.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label className="text-slate-400 text-xs">Service</Label>
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="mt-1 bg-slate-900 border border-slate-700 text-white rounded px-3 py-2 text-sm"
          >
            <option value="all">All</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <Label className="text-slate-400 text-xs">Country</Label>
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="mt-1 bg-slate-900 border border-slate-700 text-white rounded px-3 py-2 text-sm"
          >
            <option value="all">All</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>{c.flag_emoji} {c.name}</option>
            ))}
          </select>
        </div>
        <div className="ml-auto">
          <Button onClick={() => setCreating(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="h-4 w-4 mr-1" /> Add Pricing
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-slate-400 py-10 text-center">
          <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" /> Loading pricing...
        </div>
      ) : rows.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-8 text-center text-slate-500">No pricing rows.</CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => (
            <Card key={r.id} className="bg-slate-900 border-slate-800">
              <CardContent className="p-4 flex gap-3 items-start">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    <span className="mr-2">{r.flag_emoji}</span>
                    {r.country_name} <span className="text-slate-500">/</span>{' '}
                    <span className="capitalize">{r.service_name || r.service_id}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {r.stock_count} stock · {r.success_rate}% success · priority {r.priority}
                  </p>
                </div>
                <div className="text-right whitespace-nowrap">
                  <p className="text-sm font-bold text-white">₦{(r.price_cents / 100).toLocaleString()}</p>
                  <div className="text-[10px] text-slate-500 space-x-2">
                    {r.prices?.USD != null && <span>${(r.prices.USD / 100).toFixed(2)}</span>}
                    {r.prices?.EUR != null && <span>€{(r.prices.EUR / 100).toFixed(2)}</span>}
                  </div>
                  {!r.is_available && (
                    <span className="inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded bg-red-950/60 text-red-400 border border-red-900">
                      Hidden
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1 ml-2">
                  <Button size="sm" onClick={() => setEditing(r)} className="bg-slate-800 hover:bg-slate-700 text-white h-7 text-xs">Edit</Button>
                  <Button
                    size="sm"
                    onClick={() => toggleAvailable(r)}
                    className={`h-7 text-xs ${
                      r.is_available ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    {r.is_available ? 'Hide' : 'Show'}
                  </Button>
                  <Button size="sm" onClick={() => handleDelete(r)} className="h-7 text-xs bg-red-950/60 hover:bg-red-900 text-red-300">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {(creating || editing) && (
        <PricingFormModal
          pricing={editing}
          countries={countries}
          services={services}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['admin_pricing'] });
            setCreating(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function PricingFormModal({
  pricing,
  countries,
  services,
  onClose,
  onSaved,
}: {
  pricing: PricingRow | null;
  countries: { code: string; name: string; flag_emoji: string }[];
  services: { id: string; name: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);

  const [countryCode, setCountryCode] = useState(pricing?.country_code || '');
  const [serviceId, setServiceId] = useState(pricing?.service_id || '');
  const [priceNgn, setPriceNgn] = useState(pricing ? String(pricing.price_cents / 100) : '');
  const [priceUsd, setPriceUsd] = useState(pricing?.prices?.USD != null ? String(pricing.prices.USD / 100) : '');
  const [priceEur, setPriceEur] = useState(pricing?.prices?.EUR != null ? String(pricing.prices.EUR / 100) : '');
  const [stockCount, setStockCount] = useState(pricing ? String(pricing.stock_count) : '0');
  const [successRate, setSuccessRate] = useState(pricing ? String(pricing.success_rate) : '95');
  const [priority, setPriority] = useState(pricing ? String(pricing.priority) : '0');
  const [isAvailable, setIsAvailable] = useState(pricing?.is_available ?? true);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const ngnCents = Math.round(parseFloat(priceNgn || '0') * 100);
    const prices: Record<string, number> = { NGN: ngnCents };
    if (priceUsd.trim() !== '') prices.USD = Math.round(parseFloat(priceUsd) * 100);
    if (priceEur.trim() !== '') prices.EUR = Math.round(parseFloat(priceEur) * 100);

    const payload = {
      country_code: countryCode,
      service_id: serviceId,
      price_cents: ngnCents,
      prices,
      stock_count: parseInt(stockCount, 10) || 0,
      success_rate: parseFloat(successRate) || 95,
      priority: parseInt(priority, 10) || 0,
      is_available: isAvailable,
    };

    try {
      if (pricing) {
        await api.patch(`/api/v1/admin/pricing/${pricing.id}`, payload, { headers: authHeader() });
        toast.success('Pricing updated.');
      } else {
        await api.post('/api/v1/admin/pricing', payload, { headers: authHeader() });
        toast.success('Pricing created.');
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
          <h2 className="text-lg font-bold text-white">{pricing ? 'Edit Pricing' : 'Add Pricing'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-3 text-sm">
          {!pricing && (
            <>
              <div>
                <Label className="text-slate-300">Country *</Label>
                <select
                  required
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm"
                >
                  <option value="">Select country...</option>
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>{c.flag_emoji} {c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="text-slate-300">Service *</Label>
                <select
                  required
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm"
                >
                  <option value="">Select service...</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          {pricing && (
            <div className="text-xs text-slate-500">
              {pricing.flag_emoji} {pricing.country_name} / {pricing.service_name || pricing.service_id}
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
          <p className="text-[11px] text-slate-500 -mt-1">USD/EUR are optional. Blank → FX auto-convert.</p>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-slate-300">Stock</Label>
              <Input type="number" value={stockCount} onChange={(e) => setStockCount(e.target.value)} className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
            <div>
              <Label className="text-slate-300">Success %</Label>
              <Input type="number" step="0.01" value={successRate} onChange={(e) => setSuccessRate(e.target.value)} className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
            <div>
              <Label className="text-slate-300">Priority</Label>
              <Input type="number" value={priority} onChange={(e) => setPriority(e.target.value)} className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 pt-1">
            <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} className="accent-blue-500" />
            Visible in store
          </label>

          <div className="flex gap-3 pt-3">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1 border-slate-700 text-slate-300">Cancel</Button>
            <Button type="submit" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
              {saving ? 'Saving...' : pricing ? 'Save Changes' : 'Create Pricing'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

// ============ COUNTRIES TAB ============

type CountryRow = {
  code: string;
  name: string;
  flag_emoji: string;
  smspool_id: number | null;
  is_active: boolean;
};

function CountriesTab() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<CountryRow | null>(null);
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin_countries'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/admin/countries', { headers: authHeader() });
      return data.countries as CountryRow[];
    },
  });

  const countries = data || [];

  async function toggleActive(c: CountryRow) {
    try {
      await api.patch(`/api/v1/admin/countries/${c.code}`, { is_active: !c.is_active }, { headers: authHeader() });
      toast.success(c.is_active ? 'Country hidden' : 'Country visible');
      qc.invalidateQueries({ queryKey: ['admin_countries'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Toggle failed.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-400">{countries.length} countries</span>
        <Button onClick={() => setCreating(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
          <Plus className="h-4 w-4 mr-1" /> Add Country
        </Button>
      </div>

      {isLoading ? (
        <div className="text-slate-400 py-10 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" /> Loading...</div>
      ) : countries.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800"><CardContent className="p-8 text-center text-slate-500">No countries yet.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {countries.map((c) => (
            <Card key={c.code} className="bg-slate-900 border-slate-800">
              <CardContent className="p-4 flex gap-3 items-center">
                <span className="text-2xl">{c.flag_emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white">{c.name}</p>
                  <p className="text-xs text-slate-500">
                    Code: {c.code} · smspool_id: {c.smspool_id ?? '—'}
                  </p>
                </div>
                {!c.is_active && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-950/60 text-red-400 border border-red-900">Hidden</span>
                )}
                <div className="flex gap-1">
                  <Button size="sm" onClick={() => setEditing(c)} className="bg-slate-800 hover:bg-slate-700 text-white h-7 text-xs">Edit</Button>
                  <Button
                    size="sm"
                    onClick={() => toggleActive(c)}
                    className={`h-7 text-xs ${c.is_active ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-green-600 hover:bg-green-700 text-white'}`}
                  >
                    {c.is_active ? 'Hide' : 'Show'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {(creating || editing) && (
        <CountryFormModal
          country={editing}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['admin_countries'] });
            setCreating(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function CountryFormModal({ country, onClose, onSaved }: { country: CountryRow | null; onClose: () => void; onSaved: () => void; }) {
  const [saving, setSaving] = useState(false);
  const [code, setCode] = useState(country?.code || '');
  const [name, setName] = useState(country?.name || '');
  const [flag, setFlag] = useState(country?.flag_emoji || '🌍');
  const [smspoolId, setSmspoolId] = useState(country?.smspool_id != null ? String(country.smspool_id) : '');
  const [isActive, setIsActive] = useState(country?.is_active ?? true);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name,
      flag_emoji: flag,
      smspool_id: smspoolId ? parseInt(smspoolId, 10) : null,
      is_active: isActive,
    };

    try {
      if (country) {
        await api.patch(`/api/v1/admin/countries/${country.code}`, payload, { headers: authHeader() });
        toast.success('Country updated.');
      } else {
        await api.post('/api/v1/admin/countries', { ...payload, code }, { headers: authHeader() });
        toast.success('Country created.');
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
      <Card className="w-full max-w-md bg-slate-900 border-slate-800 my-8">
        <div className="p-5 border-b border-slate-800 flex items-start justify-between">
          <h2 className="text-lg font-bold text-white">{country ? 'Edit Country' : 'Add Country'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={handleSave} className="p-5 space-y-3 text-sm">
          {!country && (
            <div>
              <Label className="text-slate-300">Code (ISO) *</Label>
              <Input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g., US, GB, NG" maxLength={8} className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
          )}
          <div>
            <Label className="text-slate-300">Name *</Label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} className="bg-slate-950 border-slate-700 text-white mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-slate-300">Flag emoji</Label>
              <Input value={flag} onChange={(e) => setFlag(e.target.value)} className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
            <div>
              <Label className="text-slate-300">SMSPool ID</Label>
              <Input type="number" value={smspoolId} onChange={(e) => setSmspoolId(e.target.value)} placeholder="optional" className="bg-slate-950 border-slate-700 text-white mt-1" />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 pt-1">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-blue-500" />
            Active (shown in store)
          </label>
          <div className="flex gap-3 pt-3">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1 border-slate-700 text-slate-300">Cancel</Button>
            <Button type="submit" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
              {saving ? 'Saving...' : country ? 'Save Changes' : 'Create Country'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

// ============ SERVICES TAB ============

type ServiceRow = { id: string; name: string; icon_url: string | null };

function ServicesTab() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<ServiceRow | null>(null);
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin_services'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/admin/services', { headers: authHeader() });
      return data.services as ServiceRow[];
    },
  });

  const services = data || [];

  async function handleDelete(s: ServiceRow) {
    if (!confirm(`Delete service "${s.name}"? Fails if pricing uses it.`)) return;
    try {
      await api.delete(`/api/v1/admin/services/${s.id}`, { headers: authHeader() });
      toast.success('Service deleted.');
      qc.invalidateQueries({ queryKey: ['admin_services'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Delete failed.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-400">{services.length} services</span>
        <Button onClick={() => setCreating(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
          <Plus className="h-4 w-4 mr-1" /> Add Service
        </Button>
      </div>

      {isLoading ? (
        <div className="text-slate-400 py-10 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" /> Loading...</div>
      ) : services.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800"><CardContent className="p-8 text-center text-slate-500">No services yet.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {services.map((s) => (
            <Card key={s.id} className="bg-slate-900 border-slate-800">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white">{s.name}</p>
                  <p className="text-xs text-slate-500">ID: {s.id}</p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" onClick={() => setEditing(s)} className="bg-slate-800 hover:bg-slate-700 text-white h-7 text-xs">Edit</Button>
                  <Button size="sm" onClick={() => handleDelete(s)} className="h-7 text-xs bg-red-950/60 hover:bg-red-900 text-red-300">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {(creating || editing) && (
        <ServiceFormModal
          service={editing}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['admin_services'] });
            setCreating(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function ServiceFormModal({ service, onClose, onSaved }: { service: ServiceRow | null; onClose: () => void; onSaved: () => void; }) {
  const [saving, setSaving] = useState(false);
  const [id, setId] = useState(service?.id || '');
  const [name, setName] = useState(service?.name || '');
  const [iconUrl, setIconUrl] = useState(service?.icon_url || '');

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (service) {
        await api.patch(`/api/v1/admin/services/${service.id}`, { name, icon_url: iconUrl || null }, { headers: authHeader() });
        toast.success('Service updated.');
      } else {
        await api.post('/api/v1/admin/services', { id, name, icon_url: iconUrl || null }, { headers: authHeader() });
        toast.success('Service created.');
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
      <Card className="w-full max-w-md bg-slate-900 border-slate-800 my-8">
        <div className="p-5 border-b border-slate-800 flex items-start justify-between">
          <h2 className="text-lg font-bold text-white">{service ? 'Edit Service' : 'Add Service'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={handleSave} className="p-5 space-y-3 text-sm">
          {!service && (
            <div>
              <Label className="text-slate-300">Service ID *</Label>
              <Input required value={id} onChange={(e) => setId(e.target.value.toLowerCase())} placeholder="e.g., whatsapp" className="bg-slate-950 border-slate-700 text-white mt-1" />
              <p className="text-[11px] text-slate-500 mt-1">Lowercase slug. Used in URLs and SMSPool mapping.</p>
            </div>
          )}
          <div>
            <Label className="text-slate-300">Name *</Label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., WhatsApp" className="bg-slate-950 border-slate-700 text-white mt-1" />
          </div>
          <div>
            <Label className="text-slate-300">Icon URL (optional)</Label>
            <Input value={iconUrl} onChange={(e) => setIconUrl(e.target.value)} className="bg-slate-950 border-slate-700 text-white mt-1" />
          </div>
          <div className="flex gap-3 pt-3">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1 border-slate-700 text-slate-300">Cancel</Button>
            <Button type="submit" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
              {saving ? 'Saving...' : service ? 'Save Changes' : 'Create Service'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}