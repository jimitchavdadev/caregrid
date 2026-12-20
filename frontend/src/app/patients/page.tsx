'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { StatusBadge } from '@/components/StatusBadge';
import { apiFetch } from '@/lib/api';
import { Patient } from '@/lib/types';

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ firstName: '', lastName: '', dateOfBirth: '1985-06-15', gender: 'Female', phone: '', allergies: '', emergencyContact: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<Patient[]>(`/patients${search ? `?search=${encodeURIComponent(search)}` : ''}`);
      setPatients(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/patients', { method: 'POST', body: JSON.stringify(form) });
      setForm({ firstName: '', lastName: '', dateOfBirth: '1985-06-15', gender: 'Female', phone: '', allergies: '', emergencyContact: '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    }
  }

  return (
    <AppShell title="Patient Registry" subtitle="Register patients, track allergies, and verify active inpatient status">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleRegister} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
          <h2 className="text-base font-bold text-slate-900">Register New Patient</h2>
          {error && <div role="alert" className="rounded-lg bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
          <input required placeholder="First name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input required placeholder="Last name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input required type="date" aria-label="Date of birth" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <select aria-label="Gender" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option>Female</option>
              <option>Male</option>
              <option>Other</option>
            </select>
          </div>
          <input required placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input placeholder="Known allergies (optional)" value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input required placeholder="Emergency contact name & phone" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button type="submit" className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">
            Register Patient
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">Registered Patients ({patients.length})</h2>
            <input
              type="search"
              placeholder="Search by MRN or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          {loading ? (
            <p className="text-sm text-slate-500">Loading patients...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">MRN</th>
                    <th className="py-2 pr-3">Patient</th>
                    <th className="py-2 pr-3">Allergies</th>
                    <th className="py-2 pr-3">Contact</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patients.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-teal-800">{p.mrn}</td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">{p.firstName} {p.lastName} <span className="text-xs text-slate-500">({p.gender})</span></td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">{p.allergies || 'None'}</td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">{p.phone}</td>
                      <td className="py-2.5">{p.admissions && p.admissions.length > 0 ? <StatusBadge value="ACTIVE" /> : <span className="text-xs text-slate-400">Outpatient</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
