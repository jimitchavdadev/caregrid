'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { DashboardSummary } from '@/lib/types';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    apiFetch<DashboardSummary>('/dashboard/summary')
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load metrics'));
  }, [user]);

  return (
    <AppShell title="Operations Command Center" subtitle="Real-time hospital bed capacity, admissions acuity, and billing hand-offs">
      {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
      {!data && !error && <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading operational telemetry...</div>}
      {data && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Bed Occupancy" value={`${data.kpis.occupancyRatePct}%`} detail={`${data.kpis.occupiedBeds}/${data.kpis.totalBeds} beds occupied (${data.kpis.availableBeds} open)`} />
            <KpiCard label="Active Admissions" value={String(data.kpis.activeAdmissions)} detail={`${data.acuityBreakdown.CRITICAL} Critical · ${data.acuityBreakdown.HIGH} High acuity`} />
            <KpiCard label="Appointments & Shifts" value={String(data.kpis.upcomingAppointments)} detail={`${data.kpis.onDutyStaff} staff currently on shift`} />
            <KpiCard label="Pending Billing Handoff" value={`$${(data.kpis.pendingBillingCents / 100).toLocaleString()}`} detail={`${data.kpis.pendingBillingCount} encounters in queue`} />
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Department Bed Capacity</h2>
                <Link href="/beds" className="text-xs font-semibold text-teal-700 hover:underline">Manage Beds →</Link>
              </div>
              <div className="space-y-4">
                {data.departmentOccupancy.map((dept) => (
                  <div key={dept.departmentId}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-800">{dept.name} ({dept.code})</span>
                      <span className="text-xs text-slate-600">{dept.occupiedBeds}/{dept.totalBeds} occupied · {dept.availableBeds} free</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${dept.occupancyPct >= 80 ? 'bg-rose-500' : 'bg-teal-600'}`}
                        style={{ width: `${dept.occupancyPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Recent Audit Activity</h2>
                <Link href="/audit" className="text-xs font-semibold text-teal-700 hover:underline">Full Trail →</Link>
              </div>
              <div className="space-y-3">
                {data.recentAuditLogs.map((log) => (
                  <div key={log.id} className="border-b border-slate-100 pb-2.5 last:border-0">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge value={log.resourceType} />
                      <span className="text-[11px] text-slate-400">{new Date(log.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-800">{log.summary}</p>
                    <p className="text-[11px] text-slate-500">{log.actorEmail}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}

function KpiCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-600">{detail}</p>
    </div>
  );
}
