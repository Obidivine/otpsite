// frontend/app/dashboard/page.tsx
'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { BalanceCard } from '@/components/BalanceCard';
import { useUserSessions, useTransactions, useRentals } from '@/lib/queries';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Phone, Shield, Users, TrendingUp, Sparkles, Calendar, Gift } from 'lucide-react';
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
  const { data: rentalsData, isLoading: rentalsLoading } = useRentals();
  
  const sessions = data?.sessions ?? [];
  const rentals = rentalsData?.rentals ?? [];

  const now = Date.now();
  const activeSessions = sessions.filter(
    (s) => s.status === 'ACTIVE' && s.expiresAt > now
  );

  const totalActive = activeSessions.length + rentals.length;

  const products = [
    {
      title: 'OTP Numbers',
      desc: 'Get foreign numbers for WhatsApp, Telegram, TikTok... with instant delivery.',
      icon: Phone,
      href: '/dashboard/rent',
      color: 'text-blue-500',
      bg: 'bg-blue-950/50',
      border: 'border-blue-900/50',
      hover: 'hover:border-blue-500/50 hover:bg-blue-950/20',
    },
    {
      title: 'Long-Term Numbers',
      desc: 'Own a number you can use to get SMS codes multiple times from platforms of your choice.',
      icon: Calendar,
      href: '/dashboard/rentals',
      color: 'text-teal-500',
      bg: 'bg-teal-950/50',
      border: 'border-teal-900/50',
      hover: 'hover:border-teal-500/50 hover:bg-teal-950/20',
    },
    {
      title: 'VPN Accounts',
      desc: 'Secure, high-speed VPN logs for personal and business use.',
      icon: Shield,
      href: '/dashboard/vpn',
      color: 'text-green-500',
      bg: 'bg-green-950/50',
      border: 'border-green-900/50',
      hover: 'hover:border-green-500/50 hover:bg-green-950/20',
    },
    {
      title: 'Social Media Accounts',
      desc: 'Aged accounts for Instagram, Facebook, and Twitter to kickstart your business.',
      icon: Users,
      href: '/dashboard/socials',
      color: 'text-purple-500',
      bg: 'bg-purple-950/50',
      border: 'border-purple-900/50',
      hover: 'hover:border-purple-500/50 hover:bg-purple-950/20',
    },
    {
      title: 'Account Boosting',
      desc: 'Boost your followers, likes, and engagement for business growth.',
      icon: TrendingUp,
      href: '/dashboard/boost',
      color: 'text-amber-500',
      bg: 'bg-amber-950/50',
      border: 'border-amber-900/50',
      hover: 'hover:border-amber-500/50 hover:bg-amber-950/20',
    },
    {
      title: 'Gifts & Delivery',
      desc: 'Send curated gifts to loved ones across the US & Canada with tracked delivery.',
      icon: Gift,
      href: '/dashboard/gifts',
      color: 'text-pink-500',
      bg: 'bg-pink-950/50',
      border: 'border-pink-900/50',
      hover: 'hover:border-pink-500/50 hover:bg-pink-950/20',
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product, i) => {
            const Icon = product.icon;
            return (
              <Card key={i} className={`bg-slate-900 border ${product.border} shadow-sm transition-all ${product.hover} group`}>
                <CardContent className="p-5">
                  <div className={`inline-flex items-center justify-center w-10 h-10 rounded-lg mb-3 ${product.bg} ${product.color} border ${product.border}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-white mb-1.5">{product.title}</h3>
                  <p className="text-xs text-slate-400 mb-4 line-clamp-2">{product.desc}</p>
                  
                  <Link href={product.href}>
                    <Button className="w-full h-9 text-sm bg-slate-800 hover:bg-slate-700 text-white font-semibold group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      Explore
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