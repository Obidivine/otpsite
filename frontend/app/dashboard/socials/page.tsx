// frontend/app/dashboard/socials/page.tsx
'use client';

import { useState, Suspense } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useSocialLogs, useBuySocialLog, useBalance } from '@/lib/queries';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Users, Search, ShoppingCart, ChevronDown, ShieldCheck, Play, Link as LinkIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';

const PLATFORMS = [
  { id: 'all', label: 'All' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'email', label: 'Mail / Email' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'textnow', label: 'TextNow' },
  { id: 'others', label: 'Others' },
  { id: 'tools', label: 'Tools & update🔧👤' },
];

export default function SocialsPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading Store...</div>}>
        <SocialsContent />
      </Suspense>
    </ProtectedRoute>
  );
}

function SocialsContent() {
  const { data: logsData, isLoading } = useSocialLogs();
  const { data: balanceData } = useBalance();
  const buyMutation = useBuySocialLog();

  const [activePlatform, setActivePlatform] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [deliveryEmail, setDeliveryEmail] = useState('');
  const [deliveryWhatsapp, setDeliveryWhatsapp] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const balanceCents = balanceData?.balanceCents ?? 0;
  const logs = logsData?.logs ?? [];

  // Filter Logic
  const filteredLogs = logs.filter((log: any) => {
    const matchPlatform = activePlatform === 'all' || log.platform === activePlatform;
    const matchSearch = log.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchPlatform && matchSearch;
  });

  // Group Logic for "View All"
  const displayLogs = activePlatform === 'all' && !searchQuery
    ? filteredLogs.slice(0, 12) // Show a mix of 12 products on default view
    : filteredLogs;

  function handleBuyClick(log: any) {
    if (balanceCents < log.price_cents) {
      toast.error(`Insufficient balance. You need ₦${(log.price_cents / 100).toLocaleString()}.`);
      return;
    }
    setSelectedLog(log);
    setDialogOpen(true);
  }

  async function handleConfirmPurchase(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedLog) return;

    try {
      await buyMutation.mutateAsync({
        logId: selectedLog.id,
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
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      
      {/* HERO BANNER */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 border border-slate-700 rounded-2xl p-8 sm:p-12 text-center relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-4">
            Premium Social Media Logs 🚀
          </h1>
          <p className="text-slate-300 max-w-2xl mx-auto mb-6">
            Aged accounts, verified emails, and high-follower profiles for your business and personal use. Instant delivery, fully secure.
          </p>
        </div>
        {/* Decorative background logos (using text icons for CSS simplicity) */}
        <div className="absolute top-0 left-0 w-full h-full opacity-10 flex flex-wrap gap-8 justify-center items-center pointer-events-none text-6xl">
          <span>📘</span><span>📸</span><span>🎵</span><span>📧</span><span>📱</span>
        </div>
      </div>

          {/* 2FA LOGIN GUIDE BANNER */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <button 
          onClick={() => setIsGuideOpen(!isGuideOpen)}
          className="w-full flex items-center justify-between p-4 text-left hover:bg-slate-800/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-950/50 rounded-full text-green-500 border border-green-900/50">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-white">How to Login (2FA Guide)</h3>
              <p className="text-xs text-slate-400">how to login facebook 2FA key? Click here.</p>
            </div>
          </div>
          <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform ${isGuideOpen ? 'rotate-180' : ''}`} />
        </button>

        {isGuideOpen && (
          <div className="px-4 pb-6 pt-2 border-t border-slate-800 text-sm text-slate-300 space-y-4">
            
            <div className="bg-blue-950/30 border border-blue-900/50 rounded-lg p-4 mb-4">
              <p className="text-blue-400 font-semibold mb-1">⚠️ Important: Turn on your VPN first!</p>
              <p className="text-blue-200/70 text-xs">If the account is from the US or UK, your VPN must be set to that country before you even open the app. Otherwise, the platform will lock the account for "suspicious activity."</p>
            </div>

            <ol className="list-decimal list-inside space-y-3 ml-1 text-slate-400">
              <li>
                <strong className="text-white">Enter Credentials:</strong> Open the app and enter the Username and Password you received.
              </li>
              <li>
                <strong className="text-white">Generate 2FA Code:</strong> When asked for a 2FA/verification code, go to <a href="https://2fa.live" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">2fa.live</a> on your browser. Paste the long 2FA Key you received into the box and click <strong>Submit</strong>. Copy the 6-digit code it generates.
              </li>
              <li>
                <strong className="text-white">Log In:</strong> Paste the 6-digit code into the app to log in.
              </li>
              <li>
                <strong className="text-red-400">CRITICAL - Secure the Account:</strong> Once you are inside, immediately go to Settings and change the Password and the 2FA Key to your own personal ones.
              </li>
              <li>
                <strong className="text-white">Warm Up:</strong> Don't post immediately. Scroll through the feed for 10-15 minutes to make the account look natural.
              </li>
            </ol>

            {/* YOUTUBE VIDEO PLACEHOLDER */}
            <div className="pt-4 border-t border-slate-800 mt-4">
              <p className="font-medium text-white mb-2 flex items-center gap-2">
                <Play className="h-5 w-5 text-red-500" /> Watch the Video Tutorial
              </p>
              <a 
                href="https://t.me/otp360official/24"
                target="_blank" 
                rel="noopener noreferrer"
                className="block bg-slate-950 border border-slate-700 rounded-lg p-3 text-center text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              >
                Click here to watch how to log in fACEBOOK with 2FA
              </a>
            </div>
			
			{/* YOUTUBE VIDEO PLACEHOLDER */}
            <div className="pt-4 border-t border-slate-800 mt-4">
              <p className="font-medium text-white mb-2 flex items-center gap-2">
                <Play className="h-5 w-5 text-red-500" /> Watch the Video Tutorial
              </p>
              <a 
                href="https://t.me/otp360official/29"
                target="_blank" 
                rel="noopener noreferrer"
                className="block bg-slate-950 border border-slate-700 rounded-lg p-3 text-center text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              >
               How To Login Microsoft Textplus  with http://tempinboxer.com recovery
              </a>

          </div>
        )}
      </div>

      {/* PLATFORM FILTER BUTTONS */}
      <div className="flex flex-wrap gap-2">
        {PLATFORMS.map((p) => (
          <Button
            key={p.id}
            onClick={() => setActivePlatform(p.id)}
            className={`rounded-full px-5 py-1.5 h-auto text-sm ${
              activePlatform === p.id 
                ? 'bg-blue-600 text-white' 
                : 'bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {p.label}
          </Button>
        ))}
      </div>

      {/* SEARCH BAR */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
        <Input
          placeholder="Search Facebook USA, Instagram 0 posts, Hotmail..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-12 h-12 bg-slate-900 border-slate-700 text-white placeholder:text-slate-500 text-lg rounded-xl"
        />
      </div>

      {/* PRODUCT GRID */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-48 rounded-xl bg-slate-800" />)}
        </div>
      ) : displayLogs.length === 0 ? (
        <div className="text-center py-20 bg-slate-900 rounded-xl border border-slate-800">
          <Users className="h-12 w-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white">No logs found</h3>
          <p className="text-slate-400 mt-1">Try adjusting your search or platform filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayLogs.map((log: any) => (
            <Card key={log.id} className="bg-slate-900 border-slate-800 hover:border-slate-700 transition-colors flex flex-col">
              <CardContent className="p-5 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-500 bg-blue-950/50 px-2 py-1 rounded">
                    {log.platform}
                  </span>
                  <span className="text-xs text-slate-500">{log.stock_count} in stock</span>
                </div>
                
                <h3 className="text-sm font-bold text-white mb-4 leading-snug flex-1">
                  {log.title}
                </h3>
                
                <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-800">
                  <div className="text-xl font-bold text-white">
                    ₦{(log.price_cents / 100).toLocaleString()}
                  </div>
                  <Button 
                    onClick={() => handleBuyClick(log)}
                    className="bg-white text-black hover:bg-slate-200 font-semibold"
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" /> Buy Now
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* CROSS-LINKS AT THE BOTTOM */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 border-t border-slate-800">
        <Link href="/dashboard/rent" className="bg-slate-900 p-4 rounded-xl border border-slate-800 hover:border-blue-500 transition-colors flex items-center gap-3">
           <div className="p-2 bg-blue-950 rounded-full text-blue-500"><LinkIcon className="h-5 w-5" /></div>
           <div>
             <p className="text-white font-semibold text-sm">Need a number?</p>
             <p className="text-xs text-slate-400">Rent OTP Numbers</p>
           </div>
        </Link>
        <Link href="/dashboard/vpn" className="bg-slate-900 p-4 rounded-xl border border-slate-800 hover:border-green-500 transition-colors flex items-center gap-3">
           <div className="p-2 bg-green-950 rounded-full text-green-500"><LinkIcon className="h-5 w-5" /></div>
           <div>
             <p className="text-white font-semibold text-sm">Need a VPN?</p>
             <p className="text-xs text-slate-400">Buy VPN Logs</p>
           </div>
        </Link>
        <Link href="/dashboard/boost" className="bg-slate-900 p-4 rounded-xl border border-slate-800 hover:border-amber-500 transition-colors flex items-center gap-3">
           <div className="p-2 bg-amber-950 rounded-full text-amber-500"><LinkIcon className="h-5 w-5" /></div>
           <div>
             <p className="text-white font-semibold text-sm">Need followers?</p>
             <p className="text-xs text-slate-400">Boost Your Account</p>
           </div>
        </Link>
      </div>

      {/* PURCHASE DIALOG */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle>Complete Your Purchase</DialogTitle>
            <DialogDescription className="text-slate-400">
              Your login details will be delivered to your preferred email 📩or WhatsApp 📲 in the next 1–10 minutes. Where would you like us to send it?
            </DialogDescription>
          </DialogHeader>
          
          {selectedLog && (
            <div className="bg-slate-950 p-4 rounded-lg my-2 border border-slate-800 flex justify-between items-center">
               <span className="font-semibold text-white text-sm line-clamp-2">{selectedLog.title}</span>
               <span className="font-bold text-green-500 whitespace-nowrap ml-2">₦{(selectedLog.price_cents / 100).toLocaleString()}</span>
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
              <Button type="submit" disabled={buyMutation.isPending} className="bg-blue-600 hover:bg-blue-700 text-white">
                {buyMutation.isPending ? 'Processing...' : 'Pay with Wallet'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
