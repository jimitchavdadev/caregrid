'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { AuditLog } from '@/lib/types';

export default function AuditPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [resourceType, setResourceType] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    apiFetch<AuditLog[]>(`/audit-logs${resourceType ? `?resourceType=${resourceType}` : ''}`)
      .then(setLogs)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load audit logs'));
  }, [user, resourceType]);

  return (
    <AppShell title="Immutable Audit Trail" subtitle="Traceable record of admissions, bed allocations, schedules, and billing handoffs">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {['', 'PATIENT', 'ADMISSION', 'BED', 'APPOINTMENT', 'STAFF_SHIFT', 'BILLING_HANDOFF'].map((rt) => (
          <button
            key={rt || 'ALL'}
            type="button"
            onClick={() => setResourceType(rt)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              resourceType === rt ? 'bg-teal-600 text-white' : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {rt || 'All Resources'}
          </button>
        ))}
      </div>
      {error && <div className="mb-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Resource</th>
              <th className="px-4 py-3">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="px-4 py-3 whitespace-nowrap text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3 font-medium text-slate-800">{log.actorEmail} <span className="text-slate-400">({log.actorRole})</span></td>
                <td className="px-4 py-3 font-mono font-semibold text-teal-800">{log.action}</td>
                <td className="px-4 py-3"><StatusBadge value={log.resourceType} /></td>
                <td className="px-4 py-3 text-slate-700">{log.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
