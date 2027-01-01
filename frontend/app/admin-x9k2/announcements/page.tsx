// frontend/app/admin-x9k2/announcements/page.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Search, X, Send, CheckCircle2, Bell, Mail } from 'lucide-react';
import { toast } from 'sonner';

type Recipient = {
  id: string;
  email: string;
  wallet_currency: string;
  is_verified: boolean;
  created_at: string;
};

type Scope = 'ALL' | 'FILTERED' | 'SELECTED';

function authHeader() {
  const token = localStorage.getItem('admin_token');
  return { Authorization: `Bearer ${token}` };
}

export default function AdminAnnouncementsPage() {
  const qc = useQueryClient();

  const [scope, setScope] = useState<Scope>('ALL');
  const [q, setQ] = useState('');
  const [verified, setVerified] = useState('all');
  const [currency, setCurrency] = useState('all');
  const [sort, setSort] = useState('newest');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Form fields
  const [inAppEnabled, setInAppEnabled] = useState(false);
  const [inAppTitle, setInAppTitle] = useState('');
  const [inAppMessage, setInAppMessage] = useState('');
  const [inAppLink, setInAppLink] = useState('');

  const [emailEnabled, setEmailEnabled] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  const [previewOpen, setPreviewOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin_recipients', q, verified, currency, sort],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (verified !== 'all') params.set('verified', verified);
      if (currency !== 'all') params.set('currency', currency);
      params.set('sort', sort);
      const { data } = await api.get(`/api/v1/admin/notification-recipients?${params.toString()}`, {
        headers: authHeader(),
      });
      return data as { users: Recipient[]; total: number };
    },
  });

  const recipients = data?.users ?? [];

  // When filters change, clear selection if scope is SELECTED
  useEffect(() => {
    if (scope === 'SELECTED') {
      setSelectedIds(new Set());
    }
  }, [scope]);

  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllVisible() {
    setSelectedIds(new Set(recipients.map((r) => r.id)));
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  const selectedCount = scope === 'SELECTED' ? selectedIds.size : recipients.length;

  function openPreview() {
    if (!inAppEnabled && !emailEnabled) {
      return toast.error('Enable in-app, email, or both.');
    }
    if (inAppEnabled && (!inAppTitle.trim() || !inAppMessage.trim())) {
      return toast.error('In-app requires a title and message.');
    }
    if (emailEnabled && (!emailSubject.trim() || !emailBody.trim())) {
      return toast.error('Email requires a subject and body.');
    }
    if (scope === 'SELECTED' && selectedIds.size === 0) {
      return toast.error('Select at least one user.');
    }
    if (scope === 'FILTERED' && recipients.length === 0) {
      return toast.error('No users match this filter.');
    }
    setPreviewOpen(true);
  }

  async function handleConfirmSend() {
    setSending(true);
    try {
      const payload: any = { scope };

      if (scope === 'FILTERED') {
        payload.filters = { q, verified, currency };
      }
      if (scope === 'SELECTED') {
        payload.userIds = Array.from(selectedIds);
      }
      if (inAppEnabled) {
        payload.inApp = {
          title: inAppTitle.trim(),
          message: inAppMessage.trim(),
          link: inAppLink.trim() || undefined,
        };
      }
      if (emailEnabled) {
        payload.email = {
          subject: emailSubject.trim(),
          body: emailBody.trim(),
        };
      }

      const { data } = await api.post('/api/v1/admin/announcements/send', payload, {
        headers: authHeader(),
      });
      setLastResult(data.result);
      setPreviewOpen(false);
      toast.success(
        `Sent! In-app: ${data.result.inAppCreated ? 'yes' : 'no'} · Emails: ${data.result.emailSent} sent${data.result.emailFailed ? `, ${data.result.emailFailed} failed` : ''}`
      );

      // Clear form + selection
      setInAppTitle('');
      setInAppMessage('');
      setInAppLink('');
      setEmailSubject('');
      setEmailBody('');
      setSelectedIds(new Set());

      qc.invalidateQueries({ queryKey: ['admin_stats'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to send announcement.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Announcements</h1>
        <p className="text-sm text-slate-400 mt-1">
          Send in-app notifications and email announcements to your users.
        </p>
      </div>

      {/* AUDIENCE */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <CardTitle className="text-white text-base">Audience</CardTitle>
          <CardDescription className="text-slate-400">
            Choose who receives this announcement.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            {([
              { k: 'ALL', label: 'All users' },
              { k: 'FILTERED', label: 'Filtered users' },
              { k: 'SELECTED', label: 'Selected users' },
            ] as const).map((s) => (
              <label key={s.k} className="flex items-center gap-2 cursor-pointer text-sm">
                <input
                  type="radio"
                  checked={scope === s.k}
                  onChange={() => setScope(s.k)}
                  className="accent-blue-500"
                />
                <span className={scope === s.k ? 'text-white font-semibold' : 'text-slate-300'}>
                  {s.label}
                </span>
              </label>
            ))}
          </div>

          {/* FILTERS (for FILTERED or for SELECTED picking) */}
          {(scope === 'FILTERED' || scope === 'SELECTED') && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-3 border-t border-slate-800">
              <div className="md:col-span-2">
                <Label className="text-slate-400 text-xs">Search email</Label>
                <div className="relative mt-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <Input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="user@example.com"
                    className="pl-9 bg-slate-950 border-slate-700 text-white"
                  />
                </div>
              </div>
              <div>
                <Label className="text-slate-400 text-xs">Verification</Label>
                <select
                  value={verified}
                  onChange={(e) => setVerified(e.target.value)}
                  className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded px-3 py-2 text-sm"
                >
                  <option value="all">All</option>
                  <option value="true">Verified</option>
                  <option value="false">Unverified</option>
                </select>
              </div>
              <div>
                <Label className="text-slate-400 text-xs">Currency</Label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded px-3 py-2 text-sm"
                >
                  <option value="all">All</option>
                  <option value="NGN">NGN</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
              <div>
                <Label className="text-slate-400 text-xs">Sort</Label>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="mt-1 w-full bg-slate-950 border border-slate-700 text-white rounded px-3 py-2 text-sm"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="email_asc">Email A → Z</option>
                  <option value="email_desc">Email Z → A</option>
                </select>
              </div>
            </div>
          )}

          {/* RECIPIENT LIST for SELECTED */}
          {scope === 'SELECTED' && (
            <div className="border-t border-slate-800 pt-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400">
                  {recipients.length} users match · {selectedIds.size} selected
                </span>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={selectAllVisible} className="border-slate-700 text-slate-300 hover:bg-slate-800 h-7 text-xs">
                    Select all visible
                  </Button>
                  <Button size="sm" variant="outline" onClick={clearSelection} className="border-slate-700 text-slate-300 hover:bg-slate-800 h-7 text-xs">
                    Clear
                  </Button>
                </div>
              </div>
              {isLoading ? (
                <div className="text-slate-400 py-6 text-center text-sm">
                  <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                </div>
              ) : recipients.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No users match.</p>
              ) : (
                <div className="max-h-60 overflow-y-auto border border-slate-800 rounded-lg divide-y divide-slate-800">
                  {recipients.map((r) => {
                    const checked = selectedIds.has(r.id);
                    return (
                      <label
                        key={r.id}
                        className="flex items-center gap-3 p-2.5 hover:bg-slate-800/40 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelected(r.id)}
                          className="accent-blue-500"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-white truncate">{r.email}</p>
                          <p className="text-xs text-slate-500">
                            {r.wallet_currency} · {r.is_verified ? 'verified' : 'unverified'}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* FILTERED count preview */}
          {scope === 'FILTERED' && (
            <div className="text-xs text-slate-400 pt-2 border-t border-slate-800">
              {isLoading ? 'Loading recipients...' : `${recipients.length} user${recipients.length === 1 ? '' : 's'} match these filters.`}
            </div>
          )}
        </CardContent>
      </Card>

      {/* IN-APP */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-white text-base flex items-center gap-2">
                <Bell className="h-4 w-4 text-blue-400" />
                In-app notification
              </CardTitle>
              <CardDescription className="text-slate-400">
                Shows in the user's notification bell.
              </CardDescription>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
              <input
                type="checkbox"
                checked={inAppEnabled}
                onChange={(e) => setInAppEnabled(e.target.checked)}
                className="accent-blue-500"
              />
              Enable
            </label>
          </div>
        </CardHeader>
        {inAppEnabled && (
          <CardContent className="space-y-3">
            <div>
              <Label className="text-slate-300">Title *</Label>
              <Input
                value={inAppTitle}
                onChange={(e) => setInAppTitle(e.target.value)}
                placeholder="e.g., New feature is live!"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-300">Message *</Label>
              <textarea
                value={inAppMessage}
                onChange={(e) => setInAppMessage(e.target.value)}
                placeholder="Message shown in the notification dropdown..."
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm mt-1 min-h-[80px]"
              />
            </div>
            <div>
              <Label className="text-slate-300">Link (optional)</Label>
              <Input
                value={inAppLink}
                onChange={(e) => setInAppLink(e.target.value)}
                placeholder="/dashboard/rent"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Where the user goes when they click "View Update →".
              </p>
            </div>
          </CardContent>
        )}
      </Card>

      {/* EMAIL */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-white text-base flex items-center gap-2">
                <Mail className="h-4 w-4 text-green-400" />
                Email announcement
              </CardTitle>
              <CardDescription className="text-slate-400">
                Sent via Resend in batches (1 email per second).
              </CardDescription>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
              <input
                type="checkbox"
                checked={emailEnabled}
                onChange={(e) => setEmailEnabled(e.target.checked)}
                className="accent-blue-500"
              />
              Enable
            </label>
          </div>
        </CardHeader>
        {emailEnabled && (
          <CardContent className="space-y-3">
            <div>
              <Label className="text-slate-300">Subject *</Label>
              <Input
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                placeholder="e.g., New features now live on OTP360"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-300">Body *</Label>
              <textarea
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                placeholder="Plain text — newlines are preserved. Wrapped in OTP360 dark theme automatically."
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-md p-2.5 text-sm mt-1 min-h-[140px]"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Text only — will be wrapped in the OTP360 dark email theme. Newlines become paragraphs.
              </p>
            </div>
          </CardContent>
        )}
      </Card>

      {/* PREVIEW + SEND */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-end">
        <Button
          variant="outline"
          onClick={openPreview}
          disabled={sending}
          className="border-slate-700 text-slate-300 hover:bg-slate-800 w-full sm:w-auto"
        >
          Preview
        </Button>
        <Button
          onClick={openPreview}
          disabled={sending}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold w-full sm:w-auto"
        >
          <Send className="h-4 w-4 mr-2" />
          {sending ? 'Sending...' : 'Send Announcement'}
        </Button>
      </div>

      {/* SEND SUCCESS RESULT */}
      {lastResult && (
        <Card className="bg-green-950/40 border-green-900">
          <CardContent className="p-4 text-sm">
            <p className="font-semibold text-green-400 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> Announcement sent
            </p>
            <ul className="mt-2 text-xs text-green-200/80 space-y-1">
              <li>Recipients: {lastResult.totalRecipients}</li>
              <li>In-app notification: {lastResult.inAppCreated ? 'Created' : 'Not sent'}</li>
              <li>
                Emails: {lastResult.emailSent} sent
                {lastResult.emailFailed > 0 ? `, ${lastResult.emailFailed} failed` : ''}
              </li>
            </ul>
          </CardContent>
        </Card>
      )}

      {/* PREVIEW MODAL */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <Card className="w-full max-w-2xl bg-slate-900 border-slate-800 my-8">
            <div className="p-5 border-b border-slate-800 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Confirm Send</h2>
                <p className="text-xs text-slate-500">
                  Review everything before sending to {selectedCount} user{selectedCount === 1 ? '' : 's'}.
                </p>
              </div>
              <button onClick={() => setPreviewOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                <p className="text-xs uppercase tracking-wide text-slate-500 mb-1">Audience</p>
                <p className="text-white font-semibold">
                  {scope === 'ALL' && 'All users'}
                  {scope === 'FILTERED' && 'Filtered users'}
                  {scope === 'SELECTED' && 'Selected users'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedCount} recipient{selectedCount === 1 ? '' : 's'}
                </p>
              </div>

              {inAppEnabled && (
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">In-app preview</p>
                  <div className="bg-blue-950/20 border border-slate-800 rounded-lg p-3">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="font-semibold text-blue-400 text-sm">{inAppTitle}</p>
                      <span className="w-2 h-2 rounded-full bg-blue-500 mt-1 shrink-0"></span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-wrap">{inAppMessage}</p>
                    {inAppLink && (
                      <p className="text-xs text-blue-400 mt-2">View Update →</p>
                    )}
                  </div>
                </div>
              )}

              {emailEnabled && (
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">Email preview</p>
                  <div className="bg-[#1e293b] border border-[#334155] rounded-lg p-4">
                    <p className="text-blue-400 font-semibold text-base mb-3">{emailSubject}</p>
                    <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">{emailBody}</p>
                    <p className="text-[11px] text-slate-500 mt-4">— OTP360 Support</p>
                  </div>
                </div>
              )}

              {emailEnabled && selectedCount > 5 && (
                <div className="bg-amber-950/30 border border-amber-900/50 rounded-lg p-3 text-xs text-amber-200/80">
                  Emails are throttled at 1 per second — roughly {Math.ceil(selectedCount / 60)} minute{Math.ceil(selectedCount / 60) === 1 ? '' : 's'} for {selectedCount} recipients. Keep this tab open.
                </div>
              )}
            </div>
            <div className="p-5 border-t border-slate-800 flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setPreviewOpen(false)}
                disabled={sending}
                className="border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                Back
              </Button>
              <Button
                onClick={handleConfirmSend}
                disabled={sending}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              >
                {sending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  `Confirm & Send (${selectedCount})`
                )}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}