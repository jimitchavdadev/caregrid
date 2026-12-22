'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { AcuityLevel, Admission, Bed, Department, Patient, StaffMember } from '@/lib/types';

export default function AdmissionsPage() {
  const { user } = useAuth();
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [transferTarget, setTransferTarget] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ patientId: '', bedId: '', attendingId: '', acuity: 'HIGH' as AcuityLevel, chiefComplaint: '' });

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [admList, patList, bedList, deptList, staffList] = await Promise.all([
        apiFetch<Admission[]>('/admissions'),
        apiFetch<Patient[]>('/patients'),
        apiFetch<Bed[]>('/beds?status=AVAILABLE'),
        apiFetch<Department[]>('/departments'),
        apiFetch<StaffMember[]>('/departments/staff'),
      ]);
      setAdmissions(admList);
      setPatients(patList);
      setBeds(bedList);
      setDepartments(deptList);
      setStaff(staffList);
      setForm((prev) => ({
        ...prev,
        patientId: prev.patientId || patList[0]?.id || '',
        bedId: prev.bedId || bedList[0]?.id || '',
        attendingId: prev.attendingId || staffList[0]?.id || '',
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load admissions');
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  async function handleAdmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const chosenBed = beds.find((b) => b.id === form.bedId);
    const departmentId = chosenBed?.ward.department.id ?? departments[0]?.id;
    try {
      await apiFetch('/admissions', { method: 'POST', body: JSON.stringify({ ...form, departmentId }) });
      setForm((prev) => ({ ...prev, bedId: '', chiefComplaint: '' }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admission failed');
    }
  }

  async function handleTransfer(id: string) {
    const targetBedId = transferTarget[id] ?? beds[0]?.id;
    if (!targetBedId) return;
    setError(null);
    try {
      await apiFetch(`/admissions/${id}/transfer`, { method: 'PATCH', body: JSON.stringify({ targetBedId }) });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transfer failed');
    }
  }

  async function handleDischarge(id: string) {
    setError(null);
    try {
      await apiFetch(`/admissions/${id}/discharge`, { method: 'POST' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Discharge failed');
    }
  }

  return (
    <AppShell title="Admissions & Bed Assignment" subtitle="Atomic inpatient admission, bed transfers, acuity triage, and discharge-to-billing handoff">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleAdmit} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
          <h2 className="text-base font-bold text-slate-900">Admit Patient</h2>
          {error && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
          <select aria-label="Patient" value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {patients.map((p) => <option key={p.id} value={p.id}>{p.mrn} — {p.firstName} {p.lastName}</option>)}
          </select>
          <select aria-label="Available bed" value={form.bedId} onChange={(e) => setForm({ ...form, bedId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {beds.map((b) => <option key={b.id} value={b.id}>{b.bedCode} ({b.ward.department.code})</option>)}
          </select>
          <select aria-label="Attending clinician" value={form.attendingId} onChange={(e) => setForm({ ...form, attendingId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            {staff.map((s) => <option key={s.id} value={s.id}>{s.fullName} — {s.roleTitle}</option>)}
          </select>
          <select aria-label="Acuity" value={form.acuity} onChange={(e) => setForm({ ...form, acuity: e.target.value as AcuityLevel })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="CRITICAL">CRITICAL</option><option value="HIGH">HIGH</option><option value="MEDIUM">MEDIUM</option><option value="LOW">LOW</option>
          </select>
          <textarea required placeholder="Chief complaint & triage note" value={form.chiefComplaint} onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" rows={3} />
          <button type="submit" disabled={beds.length === 0} className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50">Admit & Allocate Bed</button>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Admissions ({admissions.length})</h2>
          {admissions.map((adm) => (
            <div key={adm.id} className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-teal-800">{adm.admissionCode}</span>
                  <StatusBadge value={adm.acuity} /><StatusBadge value={adm.status} />
                </div>
                <p className="mt-1 font-semibold text-slate-900">{adm.patient.firstName} {adm.patient.lastName} <span className="text-xs font-normal text-slate-500">({adm.patient.mrn})</span></p>
                <p className="text-xs text-slate-600">Bed {adm.bed.bedCode} · {adm.department.name} · Attending: {adm.attending.fullName}</p>
                <p className="mt-1 text-xs text-slate-500">{adm.chiefComplaint}</p>
              </div>
              {adm.status === 'ACTIVE' && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {beds.length > 0 && (
                    <>
                      <select aria-label={`Transfer bed for ${adm.admissionCode}`} value={transferTarget[adm.id] ?? beds[0].id} onChange={(e) => setTransferTarget({ ...transferTarget, [adm.id]: e.target.value })} className="rounded border border-slate-300 px-2 py-1 text-xs">
                        {beds.map((b) => <option key={b.id} value={b.id}>{b.bedCode}</option>)}
                      </select>
                      <button type="button" onClick={() => handleTransfer(adm.id)} className="rounded border border-teal-600 px-2.5 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50">Transfer</button>
                    </>
                  )}
                  <button type="button" onClick={() => handleDischarge(adm.id)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100">Discharge Patient</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
