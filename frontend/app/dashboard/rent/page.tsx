'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useRouter } from 'next/navigation';
import { ServiceSelector } from '@/components/ServiceSelector';
import { CountryCard } from '@/components/CountryCard';
import { useCatalog, useRentNumber, useBalance } from '@/lib/queries';
import type { CatalogItem } from '@/types/api';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { Package, Search, HelpCircle, ArrowUpDown, ChevronDown, TrendingUp, ShieldAlert, AlertCircle } from 'lucide-react';

export default function RentPage() {
  return (
    <ProtectedRoute>
      <RentContent />
    </ProtectedRoute>
  );
}

function RentContent() {
  const router = useRouter();
  const [service, setService] = useState<string>('whatsapp');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default'); // Added Sort State
  const [error, setError] = useState<string | null>(null);
  const [rentingCountry, setRentingCountry] = useState<string | null>(null);

  const { data: catalogData, isLoading } = useCatalog(service);
  const { data: balanceData } = useBalance();
  const rentMutation = useRentNumber();

  const catalog = catalogData?.catalog ?? [];
  const balanceCents = balanceData?.balanceCents ?? 0;
  const [isTipsOpen, setIsTipsOpen] = useState(false);

  // Filter AND Sort catalog
  const filteredCatalog = catalog
    .filter((item) => 
      item.country_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.country_code.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'price') return a.price_cents - b.price_cents;
      if (sortBy === 'alphabetical') return a.country_name.localeCompare(b.country_name);
      if (sortBy === 'success') return Number(b.success_rate) - Number(a.success_rate);
      return 0; // Default (Priority/Backend order)
    });

  async function handleRent(item: CatalogItem) {
    setError(null);
    if (balanceCents < item.price_cents) {
      toast.error(`Insufficient balance. Top up your wallet to continue.`, {
        description: `You need ₦${(item.price_cents / 100).toLocaleString('en-NG')} but have ₦${(balanceCents / 100).toLocaleString('en-NG')}.`,
        action: { label: 'Top Up', onClick: () => router.push('/dashboard/wallet') },
      });
      return;
    }

    setRentingCountry(item.country_code);
    try {
      const result = await rentMutation.mutateAsync({ service, country: item.country_code });
      toast.success(`Number rented! ${result.phoneNumber}`);
      router.push(`/dashboard/session/${encodeURIComponent(result.phoneNumber)}`);
    } catch (err: any) {
      const message = err.response?.data?.error || err.response?.data?.details || err.message || 'Failed to rent number.';
      toast.error(message);
    } finally {
      setRentingCountry(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2 text-white">Rent a Number</h1>
        <p className="text-slate-400">Choose a service and country to receive a foreign phone number.</p>
      </div>

      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="p-6">
          <ServiceSelector value={service} onChange={setService} />
        </CardContent>
      </Card>

      {/* WARNING BOX */}
            {/* FOLDABLE TIPS & INFO BOX */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden transition-all">
        <button 
          onClick={() => setIsTipsOpen(!isTipsOpen)}
          className="w-full flex items-center justify-between p-4 text-left hover:bg-slate-800/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-xl">💡</span>
            <span className="font-semibold text-white">OTP Not Arriving? Read this first.</span>
          </div>
          <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform ${isTipsOpen ? 'rotate-180' : ''}`} />
        </button>
        
        {isTipsOpen && (
          <div className="px-4 pb-4 pt-0 border-t border-slate-800 text-sm">
            
            {/* TIP 1: VPN & UPDATES */}
            <div className="flex gap-3 mt-4">
              <AlertCircle className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-white">VPN & App Updates</p>
                <p className="text-slate-400 mt-1 text-xs">
                  Ensure your app (WhatsApp, Telegram, TikTok, etc.) is fully updated. You MUST use a VPN set to the exact country of the number you are renting. If it fails, try switching to a different VPN location.
                </p>
              </div>
            </div>

            {/* TIP 2: SUCCESS RATES */}
            <div className="flex gap-3 mt-4">
              <TrendingUp className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-white">Success Rate Colors</p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-300">
                  <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-green-500"></span> 80% - 100% (Excellent)</div>
                  <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> 65% - 79% (Good)</div>
                  <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span> 50% - 64% (Fair)</div>
                  <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> Below 50% (High Risk)</div>
                </div>
              </div>
            </div>

            {/* TIP 3: REFUND POLICY */}
            <div className="flex gap-3 mt-4 bg-red-950/30 p-3 rounded-md border border-red-900/50">
              <ShieldAlert className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-red-400">Refund Policy</p>
                <p className="text-red-200/70 mt-1 text-xs">
                  Refunds are issued automatically only if the session expires without receiving a code, or if you manually cancel after 3 minutes. <strong>Once an OTP code arrives on your screen, the session is completed and refunds are no longer possible.</strong>
                </p>
              </div>
            </div>

          </div>
        )}
      </div>
      {/* END OF WARNING BOX */}

      {error && (
        <div className="text-sm text-red-400 bg-red-950/50 border border-red-900 rounded-md p-4 flex justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="font-bold">×</button>
        </div>
      )}

      <div>
        {/* HEADER, SEARCH, SORT & HELP */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-4 gap-4">
          
          <div className="flex items-center justify-between w-full lg:w-auto">
            <h2 className="text-xl font-semibold text-white">
              Countries — {service.charAt(0).toUpperCase() + service.slice(1)}
            </h2>
            <Link href="/dashboard/help" className="lg:hidden text-sm font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors">
              <HelpCircle className="h-4 w-4" /> Help
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
            {/* SEARCH */}
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search country..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-white text-sm rounded-lg pl-9 pr-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-500"
              />
            </div>

            {/* SORT */}
            <div className="relative w-full sm:w-auto">
              <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full sm:w-auto appearance-none bg-slate-900 border border-slate-700 text-white text-sm rounded-lg pl-9 pr-8 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all cursor-pointer"
              >
                <option value="default">Sort: Default</option>
                <option value="price">Cheapest First</option>
                <option value="alphabetical">A - Z</option>
                <option value="success">Best Success Rate</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-[10px]">
                ▼
              </div>
            </div>

            {/* DESKTOP HELP LINK */}
            <Link href="/dashboard/help" className="hidden lg:flex text-sm font-medium text-blue-400 hover:text-blue-300 items-center gap-1 transition-colors ml-2">
              <HelpCircle className="h-4 w-4" /> Need Help?
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-48 rounded-xl bg-slate-800" />)}
          </div>
        ) : filteredCatalog.length === 0 ? (
          <EmptyState 
            icon={Search} 
            title="No countries found" 
            description={searchQuery ? `No results for "${searchQuery}". Try a different search.` : `We don't have any numbers for ${service} right now.`} 
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCatalog.map((item) => (
              <CountryCard 
                key={item.country_code} 
                item={item} 
                onRent={handleRent} 
                isRenting={rentingCountry === item.country_code} 
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
