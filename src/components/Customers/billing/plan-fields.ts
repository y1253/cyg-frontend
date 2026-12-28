import type { LimitBy, SubscriptionPlanInput } from '@/api/customerBilling';

export interface PlanField {
  key: Exclude<keyof SubscriptionPlanInput, 'trialLimitBy' | 'paidLimitBy'>;
  label: string;
  hint: string;
  min: number;
  max: number;
  /** A USD amount (cents allowed), not a whole number. */
  money?: boolean;
  suffix?: string;
}

const WARN: PlanField = {
  key: 'warnPercent',
  label: 'Warn at',
  hint: 'Tell the customer once this much is used',
  min: 50,
  max: 99,
  suffix: '%',
};

export const TRIAL_FIELDS: Record<LimitBy, PlanField[]> = {
  USAGE: [
    { key: 'trialTransactions', label: 'Transactions', hint: 'New transactions read', min: 0, max: 100_000 },
    { key: 'trialTexts', label: 'AI texts', hint: 'Texts / WhatsApps the AI sends', min: 0, max: 100_000 },
    { key: 'trialCallMinutes', label: 'AI call minutes', hint: 'Every started minute counts', min: 0, max: 100_000 },
  ],
  COST: [
    { key: 'trialCostUsd', label: 'Cost limit (USD)', hint: 'For the whole trial', min: 0.01, max: 100_000, money: true },
  ],
};

export const PAID_FIELDS: Record<LimitBy, PlanField[]> = {
  USAGE: [
    { key: 'monthlyTransactionLimit', label: 'Transactions', hint: 'New transactions per month', min: 1, max: 10_000_000 },
    WARN,
  ],
  COST: [
    { key: 'monthlyCostUsd', label: 'Cost limit (USD)', hint: 'Per customer, per month', min: 0.01, max: 100_000, money: true },
    WARN,
  ],
};
