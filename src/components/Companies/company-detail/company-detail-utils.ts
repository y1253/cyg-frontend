import type { AppTaskSchedule } from '@/api/taskSchedules';

// ─── Global localStorage helpers ─────────────────────────────────────────────

export const GLOBAL_UI_KEY = 'cyg-ui-prefs';
export const getGlobalUI = () => {
  try { return JSON.parse(localStorage.getItem(GLOBAL_UI_KEY) ?? '{}'); } catch { return {}; }
};

const COLLAPSED_TODOS_KEY = 'cyg-collapsed-todos';
export const getCollapsedTodoIds = (): Set<number> => {
  try { return new Set(JSON.parse(localStorage.getItem(COLLAPSED_TODOS_KEY) ?? '[]')); } catch { return new Set(); }
};
export const saveCollapsedTodoId = (id: number, collapsed: boolean) => {
  try {
    const ids = getCollapsedTodoIds();
    if (collapsed) ids.add(id);
    else ids.delete(id);
    localStorage.setItem(COLLAPSED_TODOS_KEY, JSON.stringify([...ids]));
  } catch { /* storage full / private mode */ }
};

// ─── Urgency helpers ──────────────────────────────────────────────────────────

export type UrgencyTier = 'urgent' | 'overdue' | 'soon' | 'warning' | 'normal';

export function getTodoUrgency(dueDate: string | null): UrgencyTier {
  if (!dueDate) return 'normal';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate.slice(0, 10) + 'T00:00:00');
  const diffDays = (due.getTime() - today.getTime()) / 86_400_000;
  if (diffDays < -25) return 'urgent';
  if (diffDays < 0) return 'overdue';
  if (diffDays < 1) return 'soon';
  return 'normal';
}

export const urgencyBadge: Record<UrgencyTier, { label: string; className: string }> = {
  urgent:  { label: 'Overdue 25 days', className: 'bg-purple-100 text-purple-800 border-purple-300' },
  overdue: { label: 'Overdue', className: 'bg-red-100 text-red-700 border-red-200' },
  soon: { label: 'Due today', className: 'bg-orange-100 text-orange-700 border-orange-200' },
  warning: { label: '< 5 days', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  normal: { label: '', className: '' },
};

// Border+bg for open todos
export function rowBg(tier: UrgencyTier, isRecurring: boolean, isImportant: boolean): string {
  if (isRecurring) {
    if (tier === 'urgent')  return 'border-purple-400 bg-purple-100/80';
    if (tier === 'overdue') return 'border-red-300 bg-blue-50/80';
    if (tier === 'soon')    return 'border-orange-300 bg-blue-50/80';
    if (tier === 'warning') return 'border-yellow-300 bg-blue-50/80';
    if (isImportant)        return 'border-amber-300 bg-blue-50/60';
    return 'border-blue-200 bg-blue-50/60';
  }
  if (tier === 'urgent')  return 'border-purple-300 bg-purple-100';
  if (tier === 'overdue') return 'border-red-200 bg-red-50';
  if (tier === 'soon')    return 'border-orange-200 bg-orange-50';
  if (tier === 'warning') return 'border-yellow-200 bg-yellow-50';
  if (isImportant)        return 'border-amber-300 bg-amber-50/50';
  return 'border-border bg-background';
}

export function overdueLabel(dueDate: string): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate.slice(0, 10) + 'T00:00:00');
  const days = Math.round((today.getTime() - due.getTime()) / 86_400_000);
  return days === 1 ? '1 day overdue' : `${days} days overdue`;
}


export function formatDate(iso: string | null) {
  if (!iso) return null;
  return new Date(iso.slice(0, 10) + 'T00:00:00').toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

// ─── Cycle format helpers ─────────────────────────────────────────────────────

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ORDINALS = ['', '1st', '2nd', '3rd', '4th'];

/** Select option maps — also passed as `items` so triggers show labels, not values. */
export const COUNTRY_LABELS: Record<string, string> = { USA: 'USA', CANADA: 'Canada' };
export const TASK_SORT_LABELS: Record<string, string> = {
  priority: 'Priority',
  az: 'Name A → Z',
  za: 'Name Z → A',
  overdue: 'Most Overdue',
  number_asc: 'Number 1 → 9',
  number_desc: 'Number 9 → 1',
};

export function ordinal(n: number): string {
  return ORDINALS[n] ?? `${n}th`;
}

// Day-of-month phrase that understands the "last day of month" sentinel (0).
function cycleDayPhrase(cycleDay: number | null | undefined): string {
  const d = cycleDay ?? 1;
  return d === 0 ? 'last day' : ordinal(d);
}

export function formatCycle(s: AppTaskSchedule): string {
  switch (s.cycleType) {
    case 'MONTHLY_DATE':
      return `Every ${cycleDayPhrase(s.cycleDay)} of the month`;
    case 'WEEKLY_DAY':
      return `Every ${WEEKDAYS[s.cycleDay ?? 0]}`;
    case 'MONTHLY_WEEKDAY':
      return `Every ${ordinal(s.cycleNth ?? 1)} ${WEEKDAYS[s.cycleDay ?? 0]}`;
    case 'QUARTERLY':
      return `Every quarter (${cycleDayPhrase(s.cycleDay)} of month)`;
    case 'YEARLY':
      return `Every year on ${MONTHS[(s.cycleNth ?? 1) - 1]?.label ?? 'Jan'} ${cycleDayPhrase(s.cycleDay)}`;
    default:
      return `Every ${s.cycle} days`;
  }
}

// ─── Shared constants ─────────────────────────────────────────────────────────

export const BUSINESS_TYPES = [
  { value: 'REAL_ESTATE', label: 'Real Estate' },
  { value: 'ADVERTISING', label: 'Advertising' },
  { value: 'RETAIL', label: 'Retail' },
  { value: 'CONSTRUCTION', label: 'Construction' },
  { value: 'TECHNOLOGY', label: 'Technology' },
  { value: 'HEALTHCARE', label: 'Healthcare' },
  { value: 'FINANCE', label: 'Finance' },
  { value: 'OTHER', label: 'Other' },
];

export const COMPANY_TYPES = [
  { value: 'CORPORATION', label: 'Corporation' },
  { value: 'LLC', label: 'LLC' },
  { value: 'SOLE_PROPRIETOR', label: 'Sole Proprietor' },
  { value: 'PARTNERSHIP', label: 'Partnership' },
  { value: 'NON_PROFIT', label: 'Non-Profit' },
  { value: 'OTHER', label: 'Other' },
];

export const MONTHS = [
  { value: '01', label: 'January',   maxDay: 31 },
  { value: '02', label: 'February',  maxDay: 29 },
  { value: '03', label: 'March',     maxDay: 31 },
  { value: '04', label: 'April',     maxDay: 30 },
  { value: '05', label: 'May',       maxDay: 31 },
  { value: '06', label: 'June',      maxDay: 30 },
  { value: '07', label: 'July',      maxDay: 31 },
  { value: '08', label: 'August',    maxDay: 31 },
  { value: '09', label: 'September', maxDay: 30 },
  { value: '10', label: 'October',   maxDay: 31 },
  { value: '11', label: 'November',  maxDay: 30 },
  { value: '12', label: 'December',  maxDay: 31 },
];

export function formatFiscalYear(date: string | null | undefined): string | null {
  if (!date) return null;
  const m = date.match(/^2000-(\d{2})-(\d{2})/);
  if (!m) return date;
  return new Date(2000, parseInt(m[1]) - 1, parseInt(m[2])).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
  });
}

// ─── Tab bar ──────────────────────────────────────────────────────────────────

export type Tab =
  | 'details'
  | 'tasks'
  | 'resolved'
  | 'links'
  | 'schedules'
  | 'rules'
  | 'bank'
  | 'communications'
  | 'agents';
