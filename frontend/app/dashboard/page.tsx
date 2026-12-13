'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { BalanceCard } from '@/components/BalanceCard';
import { useUserSessions, useTransactions, useRentals } from '@/lib/queries';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Phone, Shield, Users, TrendingUp, Sparkles } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading dashboard...</div>}>
        <DashboardContent />
      </Suspense>
    </ProtectedRoute>
  );
}

function DashboardContent() {
  const { data: data, isLoading } = useUserSessions();
  const { data: rentalsData, isLoading: rentalsLoading } = useRentals(); // Add this
  
  const sessions = data?.sessions ?? [];
  const rentals = rentalsData?.rentals ?? []; // Add this

  const now = Date.now();
  const activeSessions = sessions.filter(
    (s) => s.status === 'ACTIVE' && s.expiresAt > now
  );

  // Calculate total active (OTP + Rentals)
  const totalActive = activeSessions.length + rentals.length;
  // ...

  const products = [
    {
      title: 'OTP Virtual Numbers',
      desc: 'Get foreign numbers for WhatsApp, Telegram, TikTok, and more. Instant delivery.',
      icon: Phone,
      href: '/dashboard/rent',
      color: 'text-blue-500',
      bg: 'bg-blue-950/50',
      border: 'border-blue-900/50',
    },
    {
      title: 'VPN Logs & PROXY',
      desc: 'Secure, high-speed VPN logs for personal and business use.',
      icon: Shield,
      href: '/dashboard/vpn', // We will create this next
      color: 'text-green-500',
      bg: 'bg-green-950/50',
      border: 'border-green-900/50',
    },
    {
      title: 'Social Media Accounts & LOGS',
      desc: 'Aged accounts for Instagram, Facebook, and Twitter to kickstart your business.',
      icon: Users,
      href: '/dashboard/socials', // We will create this next
      color: 'text-purple-500',
      bg: 'bg-purple-950/50',
      border: 'border-purple-900/50',
    },
    {
      title: 'Account Boosting',
      desc: 'Boost your followers, likes, and engagement for business growth.',
      icon: TrendingUp,
      href: '/dashboard/boost', // We will create this next
      color: 'text-amber-500',
      bg: 'bg-amber-950/50',
      border: 'border-amber-900/50',
    },
  ];

  return (
    <div className="space-y-8">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Dashboard</h1>
          <p className="text-slate-400 mt-1">Your digital utility hub. Everything you need to scale.</p>
        </div>
      </div>

      {/* BALANCE & STATS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-1">
          <BalanceCard />
        </div>
        
                <Card className="bg-slate-900 border-slate-800 shadow-none md:col-span-2">
          <CardContent className="p-6 flex flex-col justify-center h-full">
            <h3 className="text-slate-400 text-sm font-medium mb-2">Active Sessions (OTP & Rentals)</h3>
            {isLoading || rentalsLoading ? (
              <Skeleton className="h-8 w-16 bg-slate-800" />
            ) : (
              <div className="flex items-end justify-between">
                <div className="text-4xl font-bold text-white">{totalActive}</div>
                <Link href="/dashboard/history" className="text-sm text-blue-500 hover:underline">
                  View History →
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* PRODUCTS GRID */}
      <div>
        <h2 className="text-xl font-bold text-white mb-4">Our Services</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((product, i) => {
            const Icon = product.icon;
            return (
              <Card key={i} className={`bg-slate-900 border-slate-800 shadow-sm transition-all hover:border-slate-600 group`}>
                <CardContent className="p-6">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4 ${product.bg} ${product.color} border ${product.border}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{product.title}</h3>
                  <p className="text-sm text-slate-400 mb-6">{product.desc}</p>
                  
                  <Link href={product.href}>
                    <Button className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      Explore {product.title.split(' ')[0]}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
      
      {/* REFERRAL BANNER */}
      <div className="bg-gradient-to-r from-blue-900/40 to-slate-900 border border-blue-900/50 rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-500/20 rounded-full">
            <Sparkles className="h-6 w-6 text-blue-400" />
          </div>
          <div>
            <h3 className="font-bold text-white">Earn ₦1,000 per friend</h3>
            <p className="text-sm text-slate-400">Share your referral link and cash out to your bank.</p>
          </div>
        </div>
        <Link href="/dashboard/refer" className="w-full sm:w-auto">
          <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold">
            Invite Friends
          </Button>
        </Link>
      </div>
    </div>
  );
}
