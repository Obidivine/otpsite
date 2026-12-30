'use client';

import { useState, Suspense } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useProducts, useBuyProduct, useBalance } from '@/lib/queries';
import { useAuthStore } from '@/lib/store';
import { formatMoney } from '@/lib/currency';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Shield, Search, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';

const BRANDS = ['All', 'NordVPN', 'ExpressVPN', 'PIA VPN', 'Avast VPN', 'HMA VPN', 'PROXY'];
const DURATIONS = [
  'All',
  '7 Days',
  'Days to 1 Month',
  '1 Month to 3 Months',
  '3 Months to 6 Months',
  '1 Year + Upward'
];

export default function VpnPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading VPN Store...</div>}>
        <VpnContent />
      </Suspense>
    </ProtectedRoute>
  );
}

function VpnContent() {
  const { data: productData, isLoading } = useProducts('VPN');
  const { data: balanceData } = useBalance();
  const buyMutation = useBuyProduct();
  const user = useAuthStore((s) => s.user);
  const currency = (productData?.currency || user?.wallet_currency || 'NGN') as 'NGN' | 'USD' | 'EUR';

  const [selectedBrand, setSelectedBrand] = useState('All');
  const [selectedDuration, setSelectedDuration] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [deliveryEmail, setDeliveryEmail] = useState('');
  const [deliveryWhatsapp, setDeliveryWhatsapp] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);

  const balanceCents = balanceData?.balanceCents ?? 0;
  const products = productData?.products ?? [];

  const filteredProducts = products.filter((p: any) => {
    const matchBrand = selectedBrand === 'All' || p.brand === selectedBrand;
    const matchDuration = selectedDuration === 'All' || p.duration === selectedDuration;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchBrand && matchDuration && matchSearch;
  });

  function handleBuyClick(product: any) {
    if (balanceCents < product.price_cents) {
      toast.error(`Insufficient balance. You need ${formatMoney(product.price_cents, currency)}.`);
      return;
    }
    setSelectedProduct(product);
    setDialogOpen(true);
  }

  async function handleConfirmPurchase(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct) return;

    try {
      await buyMutation.mutateAsync({
        productId: selectedProduct.id,
        deliveryEmail,
        deliveryWhatsapp,
      });
      toast.success('Purchase successful! Check your email/WhatsApp shortly.');
      setDialogOpen(false);
      setDeliveryEmail('');
      setDeliveryWhatsapp('');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to complete purchase.');
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div>
        <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-2">
          <Shield className="h-8 w-8 text-green-500" />
          VPN Accounts
        </h1>
        <p className="text-slate-400 mt-1">Secure your internet traffic with premium VPN logs.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 bg-slate-900 p-4 rounded-xl border border-slate-800">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search VPN name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-slate-950 border-slate-700 text-white placeholder:text-slate-500"
          />
        </div>

        <div className="flex gap-4 flex-col sm:flex-row">
          <div className="relative">
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="appearance-none w-full sm:w-48 bg-slate-950 border border-slate-700 text-white text-sm rounded-lg pl-4 pr-10 py-2.5 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {BRANDS.map(b => <option key={b} value={b}>{b === 'All' ? 'All Brands' : b}</option>)}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={selectedDuration}
              onChange={(e) => setSelectedDuration(e.target.value)}
              className="appearance-none w-full sm:w-48 bg-slate-950 border border-slate-700 text-white text-sm rounded-lg pl-4 pr-10 py-2.5 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {DURATIONS.map(d => <option key={d} value={d}>{d === 'All' ? 'All Durations' : d}</option>)}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-48 rounded-xl bg-slate-800" />)}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="text-center py-20 bg-slate-900 rounded-xl border border-slate-800">
          <Shield className="h-12 w-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white">No VPNs found</h3>
          <p className="text-slate-400 mt-1">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProducts.map((product: any) => (
            <Card key={product.id} className="bg-slate-900 border-slate-800 hover:border-slate-700 transition-colors">
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-green-950/50 rounded-xl border border-green-900/50">
                    <Shield className="h-6 w-6 text-green-500" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-white">{formatMoney(product.price_cents, currency)}</div>
                    <div className="text-xs text-slate-500">{product.duration}</div>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-white mb-1">{product.name}</h3>
                <p className="text-sm text-slate-400 mb-6">{product.description}</p>
                <Button
                  onClick={() => handleBuyClick(product)}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold"
                >
                  Buy Now
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle>Complete Your Purchase</DialogTitle>
            <DialogDescription className="text-slate-400">
              Your VPN login will be delivered to your preferred email or WhatsApp in the next 1–10 minutes. Where would you like us to send it?
            </DialogDescription>
          </DialogHeader>

          {selectedProduct && (
            <div className="bg-slate-950 p-4 rounded-lg my-2 border border-slate-800 flex justify-between items-center">
              <span className="font-semibold text-white">{selectedProduct.name}</span>
              <span className="font-bold text-green-500">{formatMoney(selectedProduct.price_cents, currency)}</span>
            </div>
          )}

          <form onSubmit={handleConfirmPurchase} className="space-y-4">
            <div>
              <Label className="text-slate-300">Email Address (Required)</Label>
              <Input
                type="email"
                required
                value={deliveryEmail}
                onChange={(e) => setDeliveryEmail(e.target.value)}
                placeholder="you@example.com"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-300">WhatsApp Number (Optional)</Label>
              <Input
                type="tel"
                value={deliveryWhatsapp}
                onChange={(e) => setDeliveryWhatsapp(e.target.value)}
                placeholder="+234..."
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>

            <DialogFooter className="mt-6 flex-col sm:flex-row gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="border-slate-700 text-slate-300">
                Cancel
              </Button>
              <Button type="submit" disabled={buyMutation.isPending} className="bg-green-600 hover:bg-green-700 text-white">
                {buyMutation.isPending ? 'Processing...' : `Pay ${selectedProduct ? formatMoney(selectedProduct.price_cents, currency) : ''}`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}