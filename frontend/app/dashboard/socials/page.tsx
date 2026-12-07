// frontend/app/dashboard/socials/page.tsx
'use client';

import { useState } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useCustomRequest } from '@/lib/queries';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Users, Construction } from 'lucide-react';
import { toast } from 'sonner';

export default function SocialsPage() {
  const [platform, setPlatform] = useState('');
  const [details, setDetails] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const requestMutation = useCustomRequest();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await requestMutation.mutateAsync({
        type: 'Social Account',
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
            <Users className="h-8 w-8 text-purple-500" />
            Premium Social Accounts
          </h1>
          <p className="text-slate-400 mt-1">Aged accounts for business, creators, and influencers.</p>
        </div>

        {/* CONSTRUCTION BANNER */}
        <div className="bg-amber-950/50 border border-amber-900 rounded-xl p-4 flex gap-3">
          <Construction className="h-6 w-6 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-amber-400">Under Construction 🚧</h3>
            <p className="text-sm text-amber-200/70 mt-1">
              Our automated catalogue is launching soon. But if you need an account right now, fill the form below and a live agent will source it for you immediately.
            </p>
          </div>
        </div>

        <Card className="bg-slate-900 border-slate-800 shadow-none">
          <CardHeader>
            <CardTitle className="text-white">Request an Account</CardTitle>
            <CardDescription className="text-slate-400">
              Tell us what you need and how to reach you.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-slate-300">Platform</Label>
                <Input required value={platform} onChange={(e) => setPlatform(e.target.value)} placeholder="e.g., Instagram, TikTok, Facebook" className="bg-slate-950 border-slate-700 text-white mt-1" />
              </div>
              <div>
                <Label className="text-slate-300">Account Details / Requirements</Label>
                <textarea required value={details} onChange={(e) => setDetails(e.target.value)} placeholder="e.g., 2018 account with 10k followers, active for 2 years..." className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg p-3 text-sm focus:outline-none focus:border-blue-500 mt-1 min-h-[100px]" />
              </div>
              <div>
                <Label className="text-slate-300">Your WhatsApp Number</Label>
                <Input required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+234..." className="bg-slate-950 border-slate-700 text-white mt-1" />
              </div>
              <Button type="submit" disabled={requestMutation.isPending} className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold">
                {requestMutation.isPending ? 'Submitting...' : 'Submit Request'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
