// frontend/app/admin-x9k2/users/page.tsx
'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Search, X, Plus, Minus, CheckCircle2, XCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

type AdminUser = {
  id: string;
  email: string;
  phone_number: string | null;
  balance_cents: number;
  wallet_currency: string;
  is_verified: boolean;
  status: string;
  created_at: string;
};

const SYMBOLS: Record<string, string> = { NGN: '₦', USD: '$', EUR: '€' };
function money(cents: number, currency: string) {
  const sym = SYMBOLS[currency] || '₦';
  return `${sym}${(cents / 100).toLocaleString()}`;
}

function authHeader() {
  const token = localStorage.getItem('admin_token');
  return { Authorization: `Bearer ${token}` };
}

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [currency, setCurrency] = useState('all');
  const [verified, setVerified] = useState('all');
  const [sort, setSort] = useState('newest');
  const [selected, setSelected] = useState<AdminUser | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin_users', q, currency, verified, sort],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (currency !== 'all') params.set('currency', currency);
      if (verified !== 'all') params.set('verified', verified);
      params.set('sort', sort);
      params.set('limit', '50');
      const { data } = await api.get(`/api/v1/admin/users?${params.toString()}`, {
        headers: authHeader(),
      });
      return data.users as AdminUser[];
    },
  });

  const users = data || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Users</h1>
      </div>

      <div className="flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <Label className="text-slate-400 text-xs">Search email</Label>
          <div className="relative mt-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="user@example.com"
              className="pl-9 bg-slate-900 border-slate-700 text-white"
            />
          </div>
        </div>
        <div>
          <Label className="text-slate-400 text-xs">Currency</Label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="mt-1 bg-slate-900 border border-slate-700 text-white rounded px-3 py-2 text-sm"
          >
            <option value="all">All</option>
            <option value="NGN">NGN</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
        </div>
        <div>
          <Label className="text-slate-400 text-xs">Verification</Label>
          <select
            value={verified}
            onChange={(e) => setVerified(e.target.value)}
            className="mt-1 bg-slate-900 border border-slate-700 text-white rounded px-3 py-2 text-sm"
          >
            <option value="all">All</option>
            <option value="true">Verified</option>
            <option value="false">Unverified</option>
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
            <option value="email_asc">Email A → Z</option>
            <option value="email_desc">Email Z → A</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="text-slate-400 py-10 text-center">
          <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
          Loading users...
        </div>
      ) : users.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-8 text-center text-slate-500">
            No users match this filter.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <Card
              key={u.id}
              className="bg-slate-900 border-slate-800 hover:border-slate-700 cursor-pointer"
              onClick={() => setSelected(u)}
            >
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-white truncate">{u.email}</p>
                    {u.is_verified ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-500 flex-shrink-0" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-slate-500 flex-shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {u.phone_number || 'no phone'} ·{' '}
                    {new Date(u.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right whitespace-nowrap">
                  <p className="text-sm font-bold text-white">
                    {money(u.balance_cents, u.wallet_currency)}
                  </p>
                  <p className="text-xs text-slate-500">{u.wallet_currency}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selected && (
        <UserDetailModal
          user={selected}
          onClose={() => setSelected(null)}
          onUpdated={() => {
            qc.invalidateQueries({ queryKey: ['admin_users'] });
            qc.invalidateQueries({ queryKey: ['admin_stats'] });
          }}
          onDeleted={() => {
            qc.invalidateQueries({ queryKey: ['admin_users'] });
            qc.invalidateQueries({ queryKey: ['admin_stats'] });
            setSelected(null);
          }}
        />
      )}
    </div>
  );
}

function UserDetailModal({
  user,
  onClose,
  onUpdated,
  onDeleted,
}: {
  user: AdminUser;
  onClose: () => void;
  onUpdated: () => void;
  onDeleted: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [mode, setMode] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin_user_detail', user.id],
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/admin/users/${user.id}`, {
        headers: authHeader(),
      });
      return data as { user: AdminUser; transactions: any[] };
    },
  });

  const detailUser = data?.user || user;
  const txs = data?.transactions || [];

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const amountCents = Math.round(parseFloat(amount || '0') * 100);

    if (!amountCents || amountCents <= 0) {
      toast.error('Enter a valid amount.');
      setSaving(false);
      return;
    }
    if (!reason.trim()) {
      toast.error('Reason is required.');
      setSaving(false);
      return;
    }

    try {
      const { data: res } = await api.post(
        `/api/v1/admin/users/${user.id}/credit`,
        { amountCents, type: mode, reason: reason.trim() },
        { headers: authHeader() }
      );
      toast.success(res.message || 'Wallet updated.');
      setAmount('');
      setReason('');
      await refetch();
      onUpdated();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Adjustment failed.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleVerify() {
    setVerifying(true);
    try {
      const next = !detailUser.is_verified;
      await api.patch(
        `/api/v1/admin/users/${user.id}/verify`,
        { is_verified: next },
        { headers: authHeader() }
      );
      toast.success(next ? 'User verified.' : 'User unverified.');
      await refetch();
      onUpdated();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update verification.');
    } finally {
      setVerifying(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Permanently delete ${detailUser.email}? This will also delete their sessions, transactions, and orders. Cannot be undone.`)) {
      return;
    }
    setDeleting(true);
    try {
      await api.delete(`/api/v1/admin/users/${user.id}`, {
        headers: authHeader(),
      });
      toast.success('User deleted.');
      onDeleted();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Delete failed.');
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <Card className="w-full max-w-lg bg-slate-900 border-slate-800 my-8">
        <div className="p-5 border-b border-slate-800 flex items-start justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-white truncate">{detailUser.email}</h2>
            <p className="text-xs text-slate-500">
              {detailUser.id} · {detailUser.wallet_currency}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-lg p-4">
            <div>
              <p className="text-xs text-slate-500">Wallet Balance</p>
              <p className="text-2xl font-bold text-white mt-1">
                {money(detailUser.balance_cents, detailUser.wallet_currency)}
              </p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p>{detailUser.wallet_currency}</p>
              <p className={detailUser.is_verified ? 'text-green-400' : 'text-slate-500'}>
                {detailUser.is_verified ? 'Verified' : 'Unverified'}
              </p>
            </div>
          </div>

          {/* VERIFY / UNVERIFY + DELETE */}
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={toggleVerify}
              disabled={verifying}
              variant="outline"
              className={`flex-1 ${
                detailUser.is_verified
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-green-700 text-green-400 hover:bg-green-950/30'
              }`}
            >
              {verifying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : detailUser.is_verified ? (
                <>Unverify</>
              ) : (
                <>Verify</>
              )}
            </Button>
            <Button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="flex-1 bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-900"
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-1" /> Delete User
                </>
              )}
            </Button>
          </div>

          {/* ADJUSTMENT FORM */}
          <form onSubmit={handleAdjust} className="space-y-3 border-t border-slate-800 pt-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('CREDIT')}
                className={`flex-1 flex items-center justify-center gap-1 rounded-md py-2 text-sm font-semibold border ${
                  mode === 'CREDIT'
                    ? 'bg-green-600 border-green-500 text-white'
                    : 'bg-slate-950 border-slate-700 text-slate-300'
                }`}
              >
                <Plus className="h-4 w-4" /> Credit
              </button>
              <button
                type="button"
                onClick={() => setMode('DEBIT')}
                className={`flex-1 flex items-center justify-center gap-1 rounded-md py-2 text-sm font-semibold border ${
                  mode === 'DEBIT'
                    ? 'bg-red-600 border-red-500 text-white'
                    : 'bg-slate-950 border-slate-700 text-slate-300'
                }`}
              >
                <Minus className="h-4 w-4" /> Debit
              </button>
            </div>

            <div>
              <Label className="text-slate-300">Amount ({detailUser.wallet_currency})</Label>
              <Input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g., 5.00"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>

            <div>
              <Label className="text-slate-300">Reason / Note *</Label>
              <Input
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Manual bonus, refund adjustment, support credit"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>

            <Button
              type="submit"
              disabled={saving}
              className={`w-full font-semibold ${
                mode === 'CREDIT'
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
            >
              {saving
                ? 'Processing...'
                : mode === 'CREDIT'
                ? `Credit ${detailUser.wallet_currency}`
                : `Debit ${detailUser.wallet_currency}`}
            </Button>
          </form>

          {/* RECENT TRANSACTIONS */}
          <div className="border-t border-slate-800 pt-4">
            <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">
              Recent Transactions
            </p>
            {isLoading ? (
              <div className="text-slate-400 text-center py-4">
                <Loader2 className="h-4 w-4 animate-spin mx-auto" />
              </div>
            ) : txs.length === 0 ? (
              <p className="text-xs text-slate-500">No transactions yet.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {txs.map((t) => {
                  const cur = (t.currency || detailUser.wallet_currency).toUpperCase();
                  const isCredit = t.amount_cents > 0;
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between text-xs border-b border-slate-800 pb-2 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p className="text-white capitalize">
                          {t.type.toLowerCase().replace(/_/g, ' ')}
                        </p>
                        <p className="text-slate-500 truncate">{t.notes || t.reference}</p>
                      </div>
                      <div className="text-right whitespace-nowrap">
                        <p className={isCredit ? 'text-green-400' : 'text-slate-400'}>
                          {isCredit ? '+' : '-'}
                          {money(Math.abs(t.amount_cents), cur)}
                        </p>
                        <p className="text-slate-600">
                          {new Date(t.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}