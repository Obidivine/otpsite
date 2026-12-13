// frontend/app/dashboard/rentals/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useRentals } from '@/lib/queries';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { RefreshCcw, Search, ChevronDown, AlertTriangle, Clock } from 'lucide-react';

const RENTAL_PLANS = [
  { countryId: 11, name: 'USA (Provider 1)', days: 1, price: 900000, flag: '🇺🇸' },
  { countryId: 11, name: 'USA (Provider 1)', days: 7, price: 1800000, flag: '🇺🇸' },
  { countryId: 11, name: 'USA (Provider 1)', days: 28, price: 2700000, flag: '🇺🇸' },
  
  { countryId: 12, name: 'USA (Provider 2)', days: 7, price: 1800000, flag: '🇺🇸' },
  { countryId: 12, name: 'USA (Provider 2)', days: 30, price: 2850000, flag: '🇺🇸' },
  { countryId: 12, name: 'USA (Provider 2)', days: 180, price: 15000000, flag: '🇺🇸' },
  { countryId: 12, name: 'USA (Provider 2)', days: 360, price: 28500000, flag: '🇺🇸' },
  
  { countryId: 13, name: 'UK', days: 30, price: 3000000, flag: '🇬🇧' },
  { countryId: 13, name: 'UK', days: 180, price: 6000000, flag: '🇬🇧' },
  { countryId: 13, name: 'UK', days: 360, price: 8250000, flag: '🇬🇧' },
  
  { countryId: 14, name: 'Canada', days: 30, price: 3000000, flag: '🇨🇦' },
  { countryId: 9, name: 'Australia', days: 30, price: 4500000, flag: '🇦🇺' },
  { countryId: 15, name: 'Hong Kong', days: 30, price: 3300000, flag: '🇭🇰' },
];

const PROVIDERS = ['All', 'USA (Provider 1)', 'USA (Provider 2)', 'UK', 'Canada', 'Australia', 'Hong Kong'];
const DURATIONS = ['All', 1, 7, 28, 30, 180, 360];

// --- COUNTDOWN COMPONENT ---
function Countdown({ expiresAt }: { expiresAt: string }) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const calculateTime = () => {
      const difference = new Date(expiresAt).getTime() - Date.now();
      
      if (difference <= 0) {
        setTimeLeft('Expired');
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((difference / 1000 / 60) % 60);

      setTimeLeft(`${days}d ${hours}h ${minutes}m`);
    };

    calculateTime(); 
    const timer = setInterval(calculateTime, 60000); 

    return () => clearInterval(timer);
  }, [expiresAt]);

  return (
    <span className={`font-mono text-sm font-semibold ${timeLeft === 'Expired' ? 'text-red-500' : 'text-green-500'}`}>
      {timeLeft}
    </span>
  );
}

export default function RentalsPage() {
  const queryClient = useQueryClient();
  const { data: rentalsData, isLoading } = useRentals();
  const [smsCodes, setSmsCodes] = useState<Record<string, any>>({});
  
  const [selectedProvider, setSelectedProvider] = useState('All');
  const [selectedDuration, setSelectedDuration] = useState<number | string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // FIX 1: State to track which specific button is processing
  const [buyingPlanId, setBuyingPlanId] = useState<string | null>(null);

  const buyMutation = useMutation({
    mutationFn: async (plan: any) => {
      // Set the specific plan ID
      const planId = `${plan.countryId}-${plan.days}`;
      setBuyingPlanId(planId);
      
      const { data } = await api.post('/api/v1/rentals/buy', {
        countryId: plan.countryId,
        days: plan.days,
        priceCents: plan.price,
        countryName: plan.name,
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rentals'] });
      queryClient.invalidateQueries({ queryKey: ['balance'] });
      toast.success('Rental purchased successfully!');
      
      // FIX 2: Auto-scroll to Active Rentals
      setTimeout(() => {
        document.getElementById('active-rentals-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 500);
    },
    onError: (err: any) => {
      console.error("BUY RENTAL ERROR:", err.response?.data || err.message);
      toast.error(err.response?.data?.error || err.message || 'Failed to buy.');
    },
    onSettled: () => {
      setBuyingPlanId(null);
    }
  });

  const checkSmsMutation = useMutation({
    mutationFn: async (orderCode: string) => {
      const { data } = await api.post(`/api/v1/rentals/${orderCode}/check-sms`);
      return { orderCode, sms: data.sms };
    },
    onSuccess: (result) => {
      if (result.sms) {
        setSmsCodes(prev => ({ ...prev, [result.orderCode]: result.sms }));
        toast.success('New SMS received!');
      } else {
        toast.info('No new messages yet.');
      }
    },
  });

  const filteredPlans = RENTAL_PLANS.filter((plan) => {
    const matchProvider = selectedProvider === 'All' || plan.name === selectedProvider;
    const matchDuration = selectedDuration === 'All' || plan.days === Number(selectedDuration);
    const matchSearch = plan.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchProvider && matchDuration && matchSearch;
  });

  const rentals = rentalsData?.rentals || [];

  return (
    <ProtectedRoute>
      <div className="space-y-8 max-w-5xl mx-auto pb-12">
        
        {/* WARNING NOTICE */}
        <div className="bg-amber-950/50 border border-amber-900 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="h-6 w-6 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-amber-500">Important Rental Rules</h3>
            <ul className="text-sm text-amber-200/70 mt-1 list-disc list-inside space-y-1">
              <li><strong>SMS Only:</strong> These numbers cannot make calls or send SMS. They are strictly for receiving codes.</li>
              <li><strong>No Financial Services:</strong> Do not use these numbers for Banks, Crypto (Binance, etc.), or PayPal. They will fail.</li>
              <li><strong>Refunds:</strong> Refundable within 2 hours ONLY if no SMS was received.</li>
              <li><strong>Fair Use:</strong> Maximum of 25 SMS per day per number.</li>
            </ul>
          </div>
        </div>

        <div>
          <h1 className="text-3xl font-bold text-white">Long-Term Numbers</h1>
          <p className="text-slate-400">Rent real mobile numbers for weeks or months. Receive SMS codes directly on your dashboard.</p>
        </div>

        {/* FILTERS */}
        <div className="flex flex-col lg:flex-row gap-4 bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              placeholder="Search country..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-full bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500 h-10 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
          
          <div className="flex gap-4 flex-col sm:flex-row">
            <div className="relative">
              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="appearance-none w-full sm:w-48 bg-slate-950 border border-slate-700 text-white text-sm rounded-lg pl-4 pr-10 py-2.5 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                {PROVIDERS.map(p => <option key={p} value={p}>{p === 'All' ? 'All Providers' : p}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={selectedDuration}
                onChange={(e) => setSelectedDuration(e.target.value)}
                className="appearance-none w-full sm:w-48 bg-slate-950 border border-slate-700 text-white text-sm rounded-lg pl-4 pr-10 py-2.5 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                {DURATIONS.map(d => <option key={d} value={d}>{d === 'All' ? 'All Durations' : `${d} Days`}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* BUY SECTION */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlans.map((plan, i) => {
            const planId = `${plan.countryId}-${plan.days}`;
            const isThisPlanProcessing = buyingPlanId === planId;

            return (
              <Card key={i} className="bg-slate-900 border-slate-800">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                     <div className="flex items-center gap-2">
                       <span className="text-3xl">{plan.flag}</span>
                       <div>
                         <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                         <p className="text-slate-400 text-sm">{plan.days} Days Rental</p>
                       </div>
                     </div>
                     <div className="text-right">
                       <div className="text-xl font-bold text-blue-500">
                         ₦{(plan.price / 100).toLocaleString()}
                       </div>
                       <div className="text-xs text-slate-500">${(plan.price / 150000).toFixed(2)}</div>
                     </div>
                  </div>
                  <Button 
                    onClick={() => buyMutation.mutate(plan)} 
                    disabled={buyingPlanId !== null} // Disable all buttons while one is processing
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    {isThisPlanProcessing ? 'Processing...' : 'Buy Rental'}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* ACTIVE RENTALS TAB */}
        <div id="active-rentals-section"> {/* FIX: Added ID for scrolling */}
          <div className="flex items-center gap-6 border-b border-slate-800 mb-4">
            <button className="pb-2 text-white font-bold border-b-2 border-blue-500">Active Rentals</button>
            <button className="pb-2 text-slate-400 hover:text-white transition-colors">Rental History</button>
          </div>

          {isLoading ? (
            <p className="text-slate-400">Loading...</p>
          ) : rentals.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500">
               <Clock className="h-10 w-10 mx-auto mb-3 text-slate-600" />
               You have no active rentals. Pick a country to rent your first number.
            </div>
          ) : (
            <div className="space-y-4">
              {rentals.map((rental: any) => (
                <Card key={rental.id} className="bg-slate-900 border-slate-800">
                  <CardContent className="p-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div>
                      <div className="font-mono text-xl text-white font-bold">{rental.phone_number}</div>
                      <div className="text-sm text-slate-400">{rental.plan_name} · Time left: <Countdown expiresAt={rental.expires_at} /></div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      {smsCodes[rental.order_code] && (
                        <div className="bg-green-950 border border-green-900 p-3 rounded-lg text-green-400 font-mono text-sm max-w-xs truncate">
                          {smsCodes[rental.order_code].code}
                        </div>
                      )}
                      <Button 
                        onClick={() => checkSmsMutation.mutate(rental.order_code)}
                        disabled={checkSmsMutation.isPending}
                        className="bg-slate-800 text-white hover:bg-slate-700"
                      >
                        <RefreshCcw className="h-4 w-4 mr-2" /> Pull SMS
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}