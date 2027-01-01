// frontend/app/admin-x9k2/sessions/page.tsx
'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Search } from 'lucide-react';

const SYMBOLS: Record<string, string> = { NGN: '₦', USD: '$', EUR: '€' };
function money(cents: number, cur?: string) {
  const c = (cur || 'NGN').toUpperCase();
  return `${SYMBOLS[c] || '₦'}${(cents / 100).toLocaleString()}`;
}

export default function AdminSessionsPage() {
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('newest');
  const [q, setQ] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin_sessions', status, sort, q],
    queryFn: async () => {
      const token = localStorage.getItem('admin_token');
      const params = new URLSearchParams();
      if (status !== 'all') params.set('status', status);
      if (q) params.set('q', q);
      params.set('sort', sort);
      params.set('limit', '100');
      const { data } = await api.get(`/api/v1/admin/sessions?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.sessions;
    },
    refetchInterval: 30000,
  });

  const sessions = data || [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-white">OTP Sessions</h1>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <Label className="text-slate-400 text-xs">Search</Label>
          <div className="relative mt-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Email, phone, service..."
              className="pl-9 bg-slate-900 border-slate-700 text-white"
            />
          </div>
        </div>
        <div>
          <Label className="text-slate-400 text-xs">Status</Label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="mt-1 bg-slate-900 border border-slate-700 text-white rounded px-3 py-2 text-sm"
          >
            <option value="all">All</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="EXPIRED">EXPIRED</option>
            <option value="CANCELED">CANCELED</option>
          </select>
        </div>
        <div>
          <Label className="text-slate-400 text-xs">Sort</Label>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="mt-1 bg-slate-900 border border-slate-700 text-white rounded px-3 py-2 text-sm"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="text-slate-400 py-10 text-center">
          <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
          Loading sessions...
        </div>
      ) : sessions.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-8 text-center text-slate-500">
            No sessions found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {sessions.map((s: any) => (
            <Card key={s.id} className="bg-slate-900 border-slate-800">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm text-white">
                    <span className="text-xs uppercase text-slate-500 mr-2">OTP</span>
                    {s.service} · {s.phone_number}
                  </p>
                  <p className="text-xs text-slate-500">
                    {s.user_email || 'unknown user'} · {s.id}
                  </p>
                  <p className="text-xs text-slate-500">
                    Expires: {new Date(s.expires_at).toLocaleString()}
                  </p>
                </div>
                <div className="text-right whitespace-nowrap">
                  <p className="text-sm font-bold text-white">
                    {money(s.cost_cents, s.currency)}
                  </p>
                  <p className="text-xs text-slate-400">{s.status}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}