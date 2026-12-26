'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Department, StaffMember, StaffShift } from '@/lib/types';

export default function RostersPage() {
  const { user } = useAuth();
  const [shifts, setShifts] = useState<StaffShift[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    staffId: '',
    departmentId: '',
    shiftType: 'MORNING',
    shiftStart: '2026-12-23T07:00',
    shiftEnd: '2026-12-23T15:00',
    notes: '',
  });

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [sList, mList, dList] = await Promise.all([
        apiFetch<StaffShift[]>('/rosters'),
        apiFetch<StaffMember[]>('/departments/staff'),
        apiFetch<Department[]>('/departments'),
      ]);
      setShifts(sList);
      setStaff(mList);
      setDepartments(dList);
      setForm((p) => ({
        ...p,
        staffId: p.staffId || mList[0]?.id || '',
        departmentId: p.departmentId || dList[0]?.id || '',
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load rosters');
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/rosters', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          shiftStart: new Date(form.shiftStart).toISOString(),
          shiftEnd: new Date(form.shiftEnd).toISOString(),
        }),
      });
      setForm((p) => ({ ...p, notes: '' }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Shift assignment failed');
    }
  }

  async function handleRemove(id: string) {
    setError(null);
    try {
      await apiFetch(`/rosters/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove shift');
    }
  }

  return (
    <AppShell title="Staff Rosters & Shift Coverage" subtitle="Schedule clinicians across departments with overlap validation">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleAssign} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
          <h2 className="text-base font-bold text-slate-900">Assign Duty Shift</h2>
          {error && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
          <select aria-label="Staff member" value={form.staffId} onChange={(e) => setForm({ ...form, staffId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {staff.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.roleTitle})</option>)}
          </select>
          <select aria-label="Department" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select aria-label="Shift type" value={form.shiftType} onChange={(e) => setForm({ ...form, shiftType: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="MORNING">MORNING</option>
            <option value="EVENING">EVENING</option>
            <option value="NIGHT">NIGHT</option>
            <option value="ON_CALL">ON_CALL</option>
          </select>
          <input type="datetime-local" aria-label="Shift start" value={form.shiftStart} onChange={(e) => setForm({ ...form, shiftStart: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input type="datetime-local" aria-label="Shift end" value={form.shiftEnd} onChange={(e) => setForm({ ...form, shiftEnd: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input placeholder="Coverage notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button type="submit" className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">
            Assign Shift
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Active & Upcoming Shifts ({shifts.length})</h2>
          {shifts.map((shift) => (
            <div key={shift.id} className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={shift.shiftType} />
                  <span className="text-xs font-semibold text-teal-800">{shift.department.name}</span>
                </div>
                <p className="mt-1 font-semibold text-slate-900">{shift.staff.fullName} <span className="text-xs font-normal text-slate-500">— {shift.staff.roleTitle}</span></p>
                <p className="text-xs text-slate-500">{new Date(shift.shiftStart).toLocaleString()} → {new Date(shift.shiftEnd).toLocaleString()}</p>
              </div>
              <button type="button" onClick={() => handleRemove(shift.id)} className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100">
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
