// frontend/app/dashboard-x9k2/page.tsx
'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { toast } from 'sonner';

export default function SecretBroadcastPage() {
  const [password, setPassword] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const { data } = await api.post('/api/v1/admin/send-broadcast', {
        password,
        subject,
        body,
      });
      toast.success(data.message);
      setSubject('');
      setBody('');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to start broadcast.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl bg-slate-900 border-slate-800 shadow-2xl">
        <CardHeader>
          <CardTitle className="text-2xl text-white">Master Broadcast</CardTitle>
          <CardDescription className="text-slate-400">
            Send an email to all registered users instantly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSend} className="space-y-4">
            
            <div className="space-y-2">
              <label className="text-sm text-slate-300">Admin Password</label>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white"
                placeholder="Enter your secret admin password"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-300">Email Subject</label>
              <Input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white"
                placeholder="e.g., 🚨 Price Drop Alert!"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-300">Email Body (HTML allowed)</label>
              <textarea
                required
                rows={8}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg p-3 text-sm focus:outline-none focus:border-blue-500"
                placeholder="<p>Hey there!</p>&#10;<p>We just dropped our prices...</p>"
              />
              <p className="text-xs text-slate-500">
                You can use basic HTML tags like &lt;p&gt;, &lt;b&gt;, &lt;br&gt;, and &lt;a href="..."&gt;
              </p>
            </div>

            <Button 
              type="submit" 
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold h-12"
            >
              {loading ? 'Starting Broadcast...' : 'Send to All Users 🚀'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}