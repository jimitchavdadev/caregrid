'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { BillingHandoff } from '@/lib/types';

export default function BillingPage() {
  const { user } = useAuth();
  const [handoffs, setHandoffs] = useState<BillingHandoff[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [chargeDraft, setChargeDraft] = useState<Record<string, { code: string; description: string; unitCents: string }>>({});

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiFetch<BillingHandoff[]>('/billing');
      setHandoffs(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load billing hand-offs');
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addCharge(id: string) {
    setError(null);
    const d = chargeDraft[id] ?? { code: 'DIAG-01', description: 'Diagnostic Lab Panel', unitCents: '12500' };
    try {
      await apiFetch(`/billing/${id}/charges`, {
        method: 'POST',
        body: JSON.stringify({ code: d.code, description: d.description, quantity: 1, unitCents: Number(d.unitCents) }),
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add charge');
    }
  }

  async function triggerHandoff(id: string) {
    setError(null);
    try {
      await apiFetch(`/billing/${id}/handoff`, { method: 'POST' });
      setTimeout(() => void load(), 700);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Handoff dispatch failed');
    }
  }

  async function settle(id: string) {
    setError(null);
    try {
      await apiFetch(`/billing/${id}/settle`, { method: 'POST' });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Settlement failed');
    }
  }

  return (
    <AppShell title="Billing Hand-Offs" subtitle="Encounter charge reconciliation and BullMQ asynchronous revenue handoff pipeline">
      {error && <div role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
      <div className="space-y-4">
        {handoffs.map((h) => {
          const draft = chargeDraft[h.id] ?? { code: 'DIAG-01', description: 'Diagnostic Lab Panel', unitCents: '12500' };
          return (
            <div key={h.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-teal-800">{h.admission.admissionCode}</span>
                    <StatusBadge value={h.status} />
                    {h.handoffRef && <span className="font-mono text-xs text-slate-600">Ref: {h.handoffRef}</span>}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {h.admission.patient.firstName} {h.admission.patient.lastName} ({h.admission.patient.mrn}) · {h.admission.department.name}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Total Encounter Charges</p>
                  <p className="text-xl font-bold text-slate-900">${(h.totalCents / 100).toFixed(2)}</p>
                </div>
              </div>

              <ul className="my-3 space-y-1 text-xs text-slate-700">
                {h.items.map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span><span className="font-mono font-semibold">{item.code}</span> — {item.description} (x{item.quantity})</span>
                    <span className="font-medium">${((item.quantity * item.unitCents) / 100).toFixed(2)}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {h.status === 'DRAFT' && (
                  <>
                    <input value={draft.code} onChange={(e) => setChargeDraft({ ...chargeDraft, [h.id]: { ...draft, code: e.target.value } })} className="w-24 rounded border border-slate-300 px-2 py-1 text-xs" aria-label="Charge code" />
                    <input value={draft.description} onChange={(e) => setChargeDraft({ ...chargeDraft, [h.id]: { ...draft, description: e.target.value } })} className="w-48 rounded border border-slate-300 px-2 py-1 text-xs" aria-label="Charge description" />
                    <input type="number" value={draft.unitCents} onChange={(e) => setChargeDraft({ ...chargeDraft, [h.id]: { ...draft, unitCents: e.target.value } })} className="w-24 rounded border border-slate-300 px-2 py-1 text-xs" aria-label="Amount in cents" />
                    <button type="button" onClick={() => addCharge(h.id)} className="rounded border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50">Add Charge</button>
                    <button type="button" onClick={() => triggerHandoff(h.id)} className="rounded bg-teal-600 px-3 py-1 text-xs font-semibold text-white hover:bg-teal-700">Queue BullMQ Handoff</button>
                  </>
                )}
                {h.status === 'HANDED_OFF' && (
                  <button type="button" onClick={() => settle(h.id)} className="rounded bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700">Mark Settled</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
