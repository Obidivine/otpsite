// frontend/app/dashboard/boost/page.tsx
'use client';

import { useState } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useCustomRequest } from '@/lib/queries';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TrendingUp, Construction } from 'lucide-react';
import { toast } from 'sonner';

export default function BoostPage() {
  const [platform, setPlatform] = useState('');
  const [details, setDetails] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const requestMutation = useCustomRequest();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await requestMutation.mutateAsync({
        type: 'Boosting',
        platform,
        details,
        whatsappNumber: whatsapp,
      });
      toast.success('Request submitted! Our agent will reach out on WhatsApp shortly.');
      setPlatform('');
      setDetails('');
      setWhatsapp('');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to submit request.');
    }
  }

  return (
    <ProtectedRoute>
      <div className="max-w-3xl mx-auto space-y-6 pb-12">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <TrendingUp className="h-8 w-8 text-blue-500" />
            Account Boosting
          </h1>
          <p className="text-slate-400 mt-1">Grow your followers, likes, and engagement.</p>
        </div>

        {/* CONSTRUCTION BANNER */}
        <div className="bg-blue-950/50 border border-blue-900 rounded-xl p-4 flex gap-3">
          <Construction className="h-6 w-6 text-blue-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-blue-400">Under Construction 🚧</h3>
            <p className="text-sm text-blue-200/70 mt-1">
              Our automated boosting catalogue is launching soon. But if you need a boost right now, fill the form below and a live agent will assist you immediately.
            </p>
          </div>
        </div>

        <Card className="bg-slate-900 border-slate-800 shadow-none">
          <CardHeader>
            <CardTitle className="text-white">Request a Boost</CardTitle>
            <CardDescription className="text-slate-400">
              Tell us what you need and how to reach you.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-slate-300">Platform</Label>
                <Input required value={platform} onChange={(e) => setPlatform(e.target.value)} placeholder="e.g., Instagram, TikTok, Twitter" className="bg-slate-950 border-slate-700 text-white mt-1" />
              </div>
              <div>
                <Label className="text-slate-300">Boost Details / Requirements</Label>
                <textarea required value={details} onChange={(e) => setDetails(e.target.value)} placeholder="e.g., I need 5,000 real followers on my IG business page within 2 weeks..." className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg p-3 text-sm focus:outline-none focus:border-blue-500 mt-1 min-h-[100px]" />
              </div>
              <div>
                <Label className="text-slate-300">Your WhatsApp Number</Label>
                <Input required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+234..." className="bg-slate-950 border-slate-700 text-white mt-1" />
              </div>
              <Button type="submit" disabled={requestMutation.isPending} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold">
                {requestMutation.isPending ? 'Submitting...' : 'Submit Request'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
