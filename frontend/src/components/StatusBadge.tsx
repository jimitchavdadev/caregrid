const STYLES: Record<string, string> = {
  CRITICAL: 'bg-rose-100 text-rose-800 border-rose-200',
  HIGH: 'bg-amber-100 text-amber-800 border-amber-200',
  MEDIUM: 'bg-sky-100 text-sky-800 border-sky-200',
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  AVAILABLE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  OCCUPIED: 'bg-rose-100 text-rose-800 border-rose-200',
  CLEANING: 'bg-amber-100 text-amber-800 border-amber-200',
  MAINTENANCE: 'bg-slate-200 text-slate-700 border-slate-300',
  ACTIVE: 'bg-teal-100 text-teal-800 border-teal-200',
  DISCHARGED: 'bg-slate-100 text-slate-700 border-slate-200',
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  QUEUED: 'bg-amber-100 text-amber-800 border-amber-200',
  HANDED_OFF: 'bg-sky-100 text-sky-800 border-sky-200',
  SETTLED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  SCHEDULED: 'bg-sky-100 text-sky-800 border-sky-200',
  CHECKED_IN: 'bg-amber-100 text-amber-800 border-amber-200',
  IN_CONSULTATION: 'bg-teal-100 text-teal-800 border-teal-200',
  COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CANCELLED: 'bg-rose-100 text-rose-700 border-rose-200',
};

export function StatusBadge({ value }: { value: string }) {
  const cls = STYLES[value] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {value.replace(/_/g, ' ')}
    </span>
  );
}
