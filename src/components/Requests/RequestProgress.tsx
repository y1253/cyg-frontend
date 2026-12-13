import { Check, X } from 'lucide-react';
import type { FeatureStatus } from '@/api/featureRequests';
import type { StaffRequest } from '@/api/staffRequests';
import { cn } from '@/lib/utils';

const LABEL: Record<FeatureStatus, string> = {
  OPEN: 'Submitted',
  VIEWED: 'Viewed',
  PLANNED: 'Planned',
  DONE: 'Complete',
  DECLINED: 'Declined',
};

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

type Step = { label: FeatureStatus; at: string | null; reached: boolean; declined?: boolean };

/**
 * 2026-12-13: where a request stands — Submitted → Viewed → Complete, each with the date it
 * was reached (the customer site's progress bar). Planned fills the middle step; Declined
 * ends the bar red. This is how a staff member learns a status changed — they are never
 * texted or emailed.
 */
export function RequestProgress({ request: r }: { request: StaffRequest }) {
  const declined = r.status === 'DECLINED';
  const planned = r.status === 'PLANNED';
  const past = r.status !== 'OPEN';
  const steps: Step[] = [
    { label: 'OPEN', at: r.createdAt, reached: true },
    {
      label: planned ? 'PLANNED' : 'VIEWED',
      at: planned ? (r.plannedAt ?? r.viewedAt) : r.viewedAt,
      reached: past,
    },
    declined
      ? { label: 'DECLINED', at: r.declinedAt, reached: true, declined: true }
      : { label: 'DONE', at: r.doneAt, reached: r.status === 'DONE' },
  ];
  const reachedCount = steps.filter((s) => s.reached).length;

  return (
    <ol className="mt-3 flex items-start" aria-label={LABEL[r.status]}>
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex flex-1 flex-col items-center text-center">
          {i > 0 && (
            <span
              aria-hidden
              className={cn(
                'absolute top-2.5 right-1/2 h-0.5 w-full -translate-y-1/2',
                i < reachedCount ? (s.declined ? 'bg-rose-300' : 'bg-primary') : 'bg-slate-200',
              )}
            />
          )}
          <span
            className={cn(
              'relative z-10 flex size-5 items-center justify-center rounded-full ring-2 ring-white',
              s.declined
                ? 'bg-rose-500 text-white'
                : s.reached
                  ? 'bg-primary text-primary-foreground'
                  : 'border-2 border-slate-200 bg-white',
            )}
          >
            {s.declined ? <X className="size-3" /> : s.reached && <Check className="size-3" />}
          </span>
          <span
            className={cn(
              'mt-1 text-xs font-medium',
              s.declined ? 'text-rose-600' : s.reached ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {LABEL[s.label]}
          </span>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {s.reached && s.at ? fmtDate(s.at) : ' '}
          </span>
        </li>
      ))}
    </ol>
  );
}
