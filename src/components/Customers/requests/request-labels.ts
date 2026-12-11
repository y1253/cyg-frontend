import { FEATURE_STATUSES, FEATURE_TYPES, type FeatureStatus, type FeatureType } from '@/api/featureRequests';

export const FEATURE_STATUS: Record<FeatureStatus, { label: string; className: string }> = {
  OPEN: { label: 'Submitted', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  VIEWED: { label: 'Viewed', className: 'border-sky-200 bg-sky-50 text-sky-700' },
  PLANNED: { label: 'Planned', className: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  DONE: { label: 'Complete', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  DECLINED: { label: 'Declined', className: 'border-slate-200 bg-slate-50 text-slate-600' },
};

export const STATUS_ITEMS = Object.fromEntries(FEATURE_STATUSES.map((s) => [s, FEATURE_STATUS[s].label]));

/** 2026-12-09: a request is a bug report or a feature request. */
export const FEATURE_TYPE: Record<FeatureType, { label: string; className: string }> = {
  BUG: { label: 'Bug', className: 'border-rose-200 bg-rose-50 text-rose-700' },
  FEATURE: { label: 'Feature', className: 'border-violet-200 bg-violet-50 text-violet-700' },
};

export const TYPE_ITEMS = Object.fromEntries(FEATURE_TYPES.map((t) => [t, FEATURE_TYPE[t].label]));
