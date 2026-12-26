// frontend/app/admin-x9k2/audit/page.tsx
'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';

export default function AdminAuditPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin_audit'],
    queryFn: async () => {
      const token = localStorage.getItem('admin_token');
      const { data } = await api.get('/api/v1/admin/audit-log', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return data.logs;
    },
  });

  const logs = data || [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-white">Audit Log</h1>
      {isLoading ? (
        <div className="text-slate-400">Loading...</div>
      ) : logs.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-8 text-center text-slate-500">
            No admin actions recorded yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {logs.map((l: any) => (
            <Card key={l.id} className="bg-slate-900 border-slate-800">
              <CardContent className="p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-blue-400">{l.action}</span>
                  <span className="text-slate-500">
                    {new Date(l.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-slate-400 mt-1">
                  {l.admin_email} · {l.target_type} #{l.target_id}
                </p>
                {l.details && (
                  <pre className="text-slate-500 mt-1 whitespace-pre-wrap break-all">
                    {JSON.stringify(l.details, null, 2)}
                  </pre>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}