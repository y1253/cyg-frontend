import type { EscalationVerdict } from '@/api/aiInstructions';

export const TARGET_LABELS: Record<string, string> = {
  ASSISTANT: 'Chat assistant',
  ATTACHMENT_READER: 'Reading files',
  MATCHER: 'Matching receipts',
  STATEMENT_READER: 'Reading statements',
  PRODUCT_CATEGORIZER: 'Receipt item categories',
  BANK_FEED_CATEGORIZER: 'Bank-feed categories',
  SALES: 'Salesperson (people with no account)',
};

export const VERDICT: Record<EscalationVerdict, { label: string; className: string }> = {
  RUNNING: { label: 'Checking…', className: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  FIXED: { label: 'Fixed', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  NOT_AN_ISSUE: { label: 'No mistake', className: 'border-slate-200 bg-slate-50 text-slate-700' },
  UNSURE: { label: 'Unsure', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  FAILED: { label: 'Check failed', className: 'border-red-200 bg-red-50 text-red-700' },
};

export const BY_LABEL: Record<string, string> = { STRONG_AI: 'Strong AI', STAFF: 'Staff', SEED: 'Built-in' };
