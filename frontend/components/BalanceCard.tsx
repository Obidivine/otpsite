'use client';

import Link from 'next/link';
import { useBalance } from '@/lib/queries';
import { useAuthStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wallet } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney } from '@/lib/currency';

export function BalanceCard() {
  const { data, isLoading } = useBalance();
  const user = useAuthStore((s) => s.user);
  const currency = user?.wallet_currency || 'NGN';

  const balanceCents = data?.balanceCents ?? 0;
  const balanceDisplay = formatMoney(balanceCents, currency);

  return (
    <Card className="shadow-none border-slate-800 bg-slate-900 rounded-xl">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-slate-400">Wallet Balance</CardTitle>
        <Wallet className="h-4 w-4 text-slate-500" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-9 w-24 mb-2" />
        ) : (
          <div className="text-3xl font-bold text-white">{balanceDisplay}</div>
        )}
        <p className="text-xs text-slate-500 mt-1">Available for new rentals</p>
        <Link href="/dashboard/wallet" className="block mt-4">
          <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold">Top Up</Button>
        </Link>
      </CardContent>
    </Card>
  );
}