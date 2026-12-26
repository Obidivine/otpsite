// frontend/app/admin-x9k2/dashboard/page.tsx
'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Users, Clock, Package } from 'lucide-react';

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin_stats'],
    queryFn: async () => {
      const token = localStorage.getItem('admin_token');
      const { data } = await api.get('/api/v1/admin/stats/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.stats;
    },
    refetchInterval: 30000,
  });

  const { data: recent } = useQuery({
    queryKey: ['admin_recent_orders'],
    queryFn: async () => {
      const token = localStorage.getItem('admin_token');
      const { data } = await api.get('/api/v1/admin/orders?limit=10', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.orders;
    },
    refetchInterval: 30000,
  });

  if (isLoading) {
    return <div className="text-slate-400">Loading stats...</div>;
  }

  const stats = data || {};

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Overview</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={TrendingUp}
          label="Revenue Today"
          value={`₦${(stats.revenueTodayCents / 100 || 0).toLocaleString()}`}
          accent="text-green-400"
        />
        <StatCard
          icon={TrendingUp}
          label="Revenue 7 Days"
          value={`₦${(stats.revenue7dCents / 100 || 0).toLocaleString()}`}
          accent="text-blue-400"
        />
        <StatCard
          icon={Users}
          label="Total Users"
          value={(stats.totalUsers || 0).toLocaleString()}
          accent="text-purple-400"
        />
        <StatCard
          icon={Package}
          label="Total Orders"
          value={(stats.totalOrders || 0).toLocaleString()}
          accent="text-amber-400"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">Pending Gift Orders</p>
              <p className="text-3xl font-bold text-amber-400 mt-1">
                {stats.pendingGifts || 0}
              </p>
            </div>
            <Link
              href="/admin-x9k2/orders?type=gift&status=PENDING"
              className="text-sm text-blue-400 hover:underline"
            >
              View →
            </Link>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">Pending Boost Orders</p>
              <p className="text-3xl font-bold text-amber-400 mt-1">
                {stats.pendingBoost || 0}
              </p>
            </div>
            <Link
              href="/admin-x9k2/orders?type=boost&status=PENDING"
              className="text-sm text-blue-400 hover:underline"
            >
              View →
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <CardTitle className="text-white text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-blue-400" />
            Last 10 Orders
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!recent || recent.length === 0 ? (
            <p className="text-sm text-slate-500">No orders yet.</p>
          ) : (
            <div className="space-y-2">
              {recent.map((o: any) => (
                <div
                  key={`${o.kind}-${o.id}`}
                  className="flex items-center justify-between border-b border-slate-800 pb-2 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">
                      <span className="uppercase text-xs text-slate-500 mr-2">{o.kind}</span>
                      {o.item_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {o.user_email || 'unknown user'} · {o.reference}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-white">
                      ₦{(o.amount_cents / 100).toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-500">{o.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: any;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <Card className="bg-slate-900 border-slate-800">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Icon className={`h-4 w-4 ${accent}`} />
          {label}
        </div>
        <p className="text-xl font-bold text-white mt-1">{value}</p>
      </CardContent>
    </Card>
  );
}