// frontend/app/admin-x9k2/transactions/page.tsx
'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';

const TX_TYPES = [
  { value: 'all', label: 'All' },
  { value: 'DEPOSIT', label: 'Deposit' },
  { value: 'PURCHASE', label: 'Purchase' },
  { value: 'BOOST_PURCHASE', label: 'Boost Purchase' },
  { value: 'GIFT_PURCHASE', label: 'Gift Purchase' },
  { value: 'HOLD', label: 'Hold' },
  { value: 'REFUND', label: 'Refund' },
  { value: 'WITHDRAWAL', label: 'Withdrawal' },
];

export default function AdminTransactionsPage() {
  const [type, setType] = useState('all');
  const [email, setEmail] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin_transactions', type, email],
    queryFn: async () => {
      const token = localStorage.getItem('admin_token');
      const params = new URLSearchParams();
      if (type && type !== 'all') params.set('type', type);
      if (email.trim()) params.set('email', email.trim());
      params.set('limit', '200');
      const { data } = await api.get(`/api/v1/admin/transactions?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.transactions;
    },
    refetchInterval: 30000,
  });

  const txs = data || [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-white">Transactions</h1>

      <div className="flex flex-wrap gap-3">
        <div>
          <Label className="text-slate-400 text-xs">Type</Label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="mt-1 bg-slate-900 border border-slate-700 text-white rounded px-3 py-2 text-sm"
          >
            {TX_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <Label className="text-slate-400 text-xs">Filter by email</Label>
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@example.com"
            className="bg-slate-900 border-slate-700 text-white mt-1"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-slate-400 py-10 text-center">
          <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
          Loading transactions...
        </div>
      ) : txs.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-8 text-center text-slate-500">
            No transactions found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {txs.map((t: any) => {
            const amt = parseInt(String(t.amount_cents), 10);
            const positive = amt >= 0;
            return (
              <Card key={t.id} className="bg-slate-900 border-slate-800">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm text-white">
                      <span className="text-xs uppercase text-slate-500 mr-2">
                        {t.type}
                      </span>
                      {t.notes || t.reference}
                    </p>
                    <p className="text-xs text-slate-500">
                      {t.user_email || 'unknown user'} · {t.reference}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(t.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right whitespace-nowrap">
                    <p
                      className={`text-sm font-bold ${
                        positive ? 'text-green-400' : 'text-white'
                      }`}
                    >
                      {positive ? '+' : '-'}₦
                      {(Math.abs(amt) / 100).toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-400">{t.status}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}