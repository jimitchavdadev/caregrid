'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Appointment, Department, Patient, StaffMember } from '@/lib/types';

export default function AppointmentsPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    patientId: '',
    doctorId: '',
    departmentId: '',
    scheduledStart: '2026-12-22T09:00',
    scheduledEnd: '2026-12-22T09:30',
    reason: '',
  });

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [appts, pats, docs, depts] = await Promise.all([
        apiFetch<Appointment[]>('/appointments'),
        apiFetch<Patient[]>('/patients'),
        apiFetch<StaffMember[]>('/departments/staff'),
        apiFetch<Department[]>('/departments'),
      ]);
      setAppointments(appts);
      setPatients(pats);
      setStaff(docs);
      setDepartments(depts);
      setForm((p) => ({
        ...p,
        patientId: p.patientId || pats[0]?.id || '',
        doctorId: p.doctorId || docs[0]?.id || '',
        departmentId: p.departmentId || depts[0]?.id || '',
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load appointments');
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          scheduledStart: new Date(form.scheduledStart).toISOString(),
          scheduledEnd: new Date(form.scheduledEnd).toISOString(),
        }),
      });
      setForm((p) => ({ ...p, reason: '' }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scheduling failed');
    }
  }

  async function setStatus(id: string, status: string) {
    setError(null);
    try {
      await apiFetch(`/appointments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    }
  }

  return (
    <AppShell title="Appointment Scheduling" subtitle="Conflict-checked outpatient consultations and clinic check-ins">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleCreate} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
          <h2 className="text-base font-bold text-slate-900">Schedule Consultation</h2>
          {error && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
          <select aria-label="Patient" value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {patients.map((p) => <option key={p.id} value={p.id}>{p.mrn} — {p.firstName} {p.lastName}</option>)}
          </select>
          <select aria-label="Clinician" value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {staff.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
          </select>
          <select aria-label="Department" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <input type="datetime-local" aria-label="Start time" value={form.scheduledStart} onChange={(e) => setForm({ ...form, scheduledStart: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input type="datetime-local" aria-label="End time" value={form.scheduledEnd} onChange={(e) => setForm({ ...form, scheduledEnd: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input required placeholder="Consultation reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button type="submit" className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">
            Book Appointment
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Scheduled Visits ({appointments.length})</h2>
          {appointments.map((a) => (
            <div key={a.id} className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={a.status} />
                  <span className="text-xs font-semibold text-slate-600">{a.department.name}</span>
                </div>
                <p className="mt-1 font-semibold text-slate-900">{a.patient.firstName} {a.patient.lastName} · <span className="font-normal text-slate-600">{a.doctor.fullName}</span></p>
                <p className="text-xs text-slate-500">{new Date(a.scheduledStart).toLocaleString()} — {a.reason}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {a.status === 'SCHEDULED' && (
                  <button type="button" onClick={() => setStatus(a.id, 'CHECKED_IN')} className="rounded bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white">Check In</button>
                )}
                {a.status === 'CHECKED_IN' && (
                  <button type="button" onClick={() => setStatus(a.id, 'COMPLETED')} className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">Complete</button>
                )}
                {a.status !== 'COMPLETED' && a.status !== 'CANCELLED' && (
                  <button type="button" onClick={() => setStatus(a.id, 'CANCELLED')} className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700">Cancel</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
