'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/currency';
import type { CatalogItem } from '@/types/api';
import { TrendingUp, Package } from 'lucide-react';

interface CountryCardProps {
  item: CatalogItem;
  onRent: (item: CatalogItem) => void;
  isRenting: boolean;
  currency?: 'NGN' | 'USD' | 'EUR';
}

export function CountryCard({
  item,
  onRent,
  isRenting,
  currency = 'NGN',
}: CountryCardProps) {
  const priceDisplay = formatMoney(item.price_cents, currency);
  const successRate = Number(item.success_rate).toFixed(0);
  const outOfStock = item.stock_count <= 0;

  const getDotColor = (rate: number) => {
    if (rate >= 80) return 'bg-green-500';
    if (rate >= 65) return 'bg-blue-500';
    if (rate >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const dotColor = getDotColor(Number(item.success_rate));

  return (
    <Card className="bg-slate-900 border-slate-800 shadow-sm transition-all hover:border-slate-700">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl drop-shadow-md">{item.flag_emoji}</span>
            <div>
              <div className="font-semibold text-white">{item.country_name}</div>
              <div className="text-xs text-slate-400 font-medium">{item.country_code}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xl font-bold text-white">{priceDisplay}</div>
            <div className="text-xs text-slate-500">per number</div>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs mb-5">
          <span className="flex items-center gap-1.5 text-slate-300 font-medium bg-slate-800/50 px-2 py-1 rounded-md">
            <span className={`w-2 h-2 rounded-full ${dotColor}`}></span>
            <TrendingUp className="h-3.5 w-3.5 ml-1" />
            {successRate}% success
          </span>

          <span className="flex items-center gap-1.5 text-slate-400">
            <Package className="h-3.5 w-3.5" />
            {item.stock_count} in stock
          </span>
        </div>

        <Button
          className={`w-full font-semibold ${
            outOfStock
              ? 'bg-slate-800 text-slate-500'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
          onClick={() => onRent(item)}
          disabled={isRenting || outOfStock}
        >
          {outOfStock ? 'Out of Stock' : isRenting ? 'Renting...' : 'Rent This Number'}
        </Button>
      </CardContent>
    </Card>
  );
}