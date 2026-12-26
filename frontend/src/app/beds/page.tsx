'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Bed, BedStatus } from '@/lib/types';

export default function BedsPage() {
  const { user } = useAuth();
  const [beds, setBeds] = useState<Bed[]>([]);
  const [filter, setFilter] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiFetch<Bed[]>(`/beds${filter ? `?status=${filter}` : ''}`);
      setBeds(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load beds');
    }
  }, [user, filter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function changeStatus(id: string, status: BedStatus) {
    setError(null);
    try {
      await apiFetch(`/beds/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Status update failed');
    }
  }

  return (
    <AppShell title="Bed Allocation Matrix" subtitle="Live ward occupancy and housekeeping turnover controls">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['', 'AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE'].map((st) => (
            <button
              key={st || 'ALL'}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filter === st ? 'bg-teal-600 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {st || 'All Beds'}
            </button>
          ))}
        </div>
        {error && <span className="text-xs font-medium text-rose-700">{error}</span>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {beds.map((bed) => {
          const occupant = bed.admissions?.[0]?.patient;
          return (
            <div key={bed.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-slate-900">{bed.bedCode}</span>
                <StatusBadge value={bed.status} />
              </div>
              <p className="mt-1 text-xs font-medium text-slate-600">{bed.ward.name} · {bed.ward.department.code}</p>
              <p className="text-[11px] text-slate-400">Room {bed.roomNumber} · {bed.bedType}</p>
              {occupant && (
                <p className="mt-2 rounded bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800">
                  {occupant.firstName} {occupant.lastName} ({occupant.mrn})
                </p>
              )}
              <div className="mt-3 flex gap-2">
                {bed.status === 'CLEANING' && (
                  <button type="button" onClick={() => changeStatus(bed.id, 'AVAILABLE')} className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700">
                    Mark Ready
                  </button>
                )}
                {bed.status === 'AVAILABLE' && (
                  <button type="button" onClick={() => changeStatus(bed.id, 'MAINTENANCE')} className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    Maintenance
                  </button>
                )}
                {bed.status === 'MAINTENANCE' && (
                  <button type="button" onClick={() => changeStatus(bed.id, 'AVAILABLE')} className="rounded bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-700">
                    Restore Available
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
