'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuthStore } from '@/lib/store';
import { useSettings, useSwitchCurrency, useChangePassword } from '@/lib/queries';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const CURRENCIES: Array<'NGN' | 'USD' | 'EUR'> = ['NGN', 'USD', 'EUR'];

function SettingsContent() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading } = useSettings();
  const switchCurrency = useSwitchCurrency();
  const changePassword = useChangePassword();

  const currentCurrency = (data?.user?.wallet_currency || user?.wallet_currency || 'NGN') as 'NGN' | 'USD' | 'EUR';
  const balanceCents = data?.user?.balance_cents ?? 0;

  const [pendingCurrency, setPendingCurrency] = useState<'NGN' | 'USD' | 'EUR' | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  function handleCurrencyClick(cur: 'NGN' | 'USD' | 'EUR') {
    if (cur === currentCurrency) return;
    if (balanceCents > 0) {
      setPendingCurrency(cur);
      setConfirmOpen(true);
    } else {
      doSwitch(cur);
    }
  }

  async function doSwitch(cur: 'NGN' | 'USD' | 'EUR') {
    setConfirmOpen(false);
    try {
      const res = await switchCurrency.mutateAsync(cur);
      toast.success(res.message || `Switched to ${cur}`);
      // Update local auth store so UI reflects immediately
      if (user) {
        useAuthStore.getState().setAuth(
          useAuthStore.getState().token as string,
          { ...user, wallet_currency: cur, balance_cents: 0 }
        );
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to switch currency.');
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    try {
      await changePassword.mutateAsync({ currentPassword, newPassword });
      toast.success('Password updated.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update password.');
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold text-white">Settings</h1>
        <p className="text-slate-400 mt-1">Manage your account preferences.</p>
      </div>

      <Card className="bg-slate-900 border-slate-800 shadow-none">
        <CardHeader>
          <CardTitle className="text-white">Wallet Currency</CardTitle>
          <CardDescription className="text-slate-400">
            Your wallet and all purchases use this currency.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {CURRENCIES.map((cur) => (
              <button
                key={cur}
                type="button"
                disabled={switchCurrency.isPending || isLoading}
                onClick={() => handleCurrencyClick(cur)}
                className={`rounded-md border py-3 text-sm font-medium transition-colors ${
                  currentCurrency === cur
                    ? 'border-blue-500 bg-blue-600/20 text-blue-400'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                }`}
              >
                {cur === 'NGN' ? '₦ NGN' : cur === 'USD' ? '$ USD' : '€ EUR'}
                {currentCurrency === cur && <span className="block text-xs text-blue-400 mt-1">Current</span>}
              </button>
            ))}
          </div>
          {balanceCents > 0 && (
            <p className="text-xs text-amber-400">
              Warning: switching currency will wipe your current balance ({currentCurrency}) to zero.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="bg-slate-900 border-slate-800 shadow-none">
        <CardHeader>
          <CardTitle className="text-white">Change Password</CardTitle>
          <CardDescription className="text-slate-400">Update your account password.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Current Password</Label>
              <Input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">New Password</Label>
              <Input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="bg-slate-950 border-slate-700 text-white"
              />
            </div>
            <Button type="submit" disabled={changePassword.isPending} className="bg-blue-600 hover:bg-blue-700 text-white">
              {changePassword.isPending ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white">
          <DialogHeader>
            <DialogTitle>Switch currency to {pendingCurrency}?</DialogTitle>
            <DialogDescription className="text-slate-400">
              Your current balance of {(balanceCents / 100).toLocaleString()} {currentCurrency} will be cleared to zero. You will start fresh in {pendingCurrency}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)} className="border-slate-700 text-slate-300 hover:bg-slate-800">
              Cancel
            </Button>
            <Button
              onClick={() => pendingCurrency && doSwitch(pendingCurrency)}
              disabled={switchCurrency.isPending}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {switchCurrency.isPending ? 'Switching...' : 'Switch and Wipe Balance'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <ProtectedRoute>
      <SettingsContent />
    </ProtectedRoute>
  );
}