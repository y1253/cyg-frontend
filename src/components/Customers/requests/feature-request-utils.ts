import type { FeatureRequest } from '@/api/featureRequests';
import { fmtDateTime } from '@/components/Customers/customer-format';

/** 2026-12-13: how a customer chose to hear about one request (Building together). */
export const CONTACT_LABEL: Record<string, string> = { CALL: 'phone call', SMS: 'text', EMAIL: 'email' };

/** "Submitted Dec 9 · Viewed Dec 10 · Complete Dec 12" — each status's first date. */
export function statusDates(r: FeatureRequest): string {
  return [
    ['Submitted', r.createdAt],
    ['Viewed', r.viewedAt],
    ['Planned', r.plannedAt],
    ['Complete', r.doneAt],
    ['Declined', r.declinedAt],
  ]
    .filter(([, at]) => at)
    .map(([label, at]) => `${label} ${fmtDateTime(at!)}`)
    .join(' · ');
}

/** The name on a file / video: the customer's or the staff member's. */
export const askerName = (a: { customer: { name: string } | null; user: { name: string } | null }) =>
  a.customer?.name ?? a.user?.name ?? 'Someone';

/** 75 → "1:15". */
export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
