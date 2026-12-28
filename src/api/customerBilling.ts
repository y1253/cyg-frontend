import { http } from './client';

const API = '/api';

// ── Plan ─────────────────────────────────────────────────────────────────────

/** 2026-12-28: what stops a customer — counts, or what they cost us in USD. */
export type LimitBy = 'USAGE' | 'COST';

/** The monthly plan: a subscriber's transaction limit and the free trial's allowances. */
export interface SubscriptionPlan {
  monthlyTransactionLimit: number;
  warnPercent: number;
  trialTransactions: number;
  trialTexts: number;
  trialCallMinutes: number;
  /** The free trial and paid customers are each limited by usage or by cost. */
  trialLimitBy: LimitBy;
  paidLimitBy: LimitBy;
  trialCostUsd: number;
  monthlyCostUsd: number;
  updatedAt: string;
}

export type SubscriptionPlanInput = Omit<SubscriptionPlan, 'updatedAt'>;

// ── Subscriptions ────────────────────────────────────────────────────────────

export type SubscriptionStatus =
  | 'NONE'
  | 'INCOMPLETE'
  | 'INCOMPLETE_EXPIRED'
  | 'TRIALING'
  | 'ACTIVE'
  | 'PAST_DUE'
  | 'UNPAID'
  | 'CANCELED'
  | 'PAUSED';

/** Why the customer can (or cannot) use the app — the customer API's `accessOf`. */
export type AccessReason = 'PAID' | 'PAST_DUE' | 'FREE' | 'TRIAL' | 'TRIAL_USED' | 'UNPAID' | 'ENDED' | 'NONE';

export type SubscriptionFilter = 'all' | 'active' | 'past_due' | 'free' | 'trial' | 'trial_used' | 'locked';

export type TrialItem = 'transactions' | 'texts' | 'callMinutes';

export interface UsedOf {
  used: number;
  limit: number;
}

/** What a customer cost us (AI + texts + calls) against the USD limit. */
export interface CostOf {
  usedUsd: number;
  limitUsd: number;
}

export interface TrialUsage {
  transactions: UsedOf;
  texts: UsedOf;
  callMinutes: UsedOf;
  usedUp: TrialItem[];
  limitBy: LimitBy;
  cost: CostOf;
  /** Over, by whichever limit applies. */
  over: boolean;
}

export interface CustomerSubscriptionRow {
  /** `stripeCustomerId`: its Stripe Customer (every account has one since 2026-11-25). */
  customer: { id: number; name: string; email: string | null; phone: string | null; stripeCustomerId: string | null };
  status: SubscriptionStatus;
  access: AccessReason;
  amountCents: number | null;
  currency: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  freeUntil: string | null;
  freeForever: boolean;
  failedSince: string | null;
  lastFailureMessage: string | null;
  everPaid: boolean;
  trialStartedAt: string | null;
  /** The customer's own limit; null = the plan's. */
  transactionLimit: number | null;
  /** The customer's own monthly USD limit; null = the plan's. */
  costLimitUsd: number | null;
  month: { month: string; used: number; limit: number; limitBy: LimitBy; cost: CostOf };
  /** Only for a customer who never paid. */
  trial: TrialUsage | null;
}

export interface SubscriptionsResponse {
  month: string;
  counts: Record<SubscriptionFilter, number>;
  subscriptions: CustomerSubscriptionRow[];
}

// ── Billing transactions ─────────────────────────────────────────────────────

export type BillingTransactionKind = 'SUBSCRIPTION_START' | 'RENEWAL' | 'PRORATION' | 'REFUND' | 'DISPUTE' | 'FREE_PROMO';
export type BillingTransactionStatus = 'SUCCEEDED' | 'FAILED' | 'ACTION_REQUIRED' | 'REFUNDED' | 'DISPUTED' | 'FREE';

export interface BillingTransaction {
  id: number;
  customerId: number;
  kind: BillingTransactionKind;
  status: BillingTransactionStatus;
  amountCents: number;
  currency: string;
  attemptCount: number | null;
  failureCode: string | null;
  declineCode: string | null;
  failureMessage: string | null;
  nextRetryAt: string | null;
  cardBrand: string | null;
  cardLast4: string | null;
  cardExpMonth: number | null;
  cardExpYear: number | null;
  hostedInvoiceUrl: string | null;
  invoicePdfUrl: string | null;
  receiptUrl: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  promoCode: string | null;
  occurredAt: string;
  customer: { id: number; name: string; email: string | null };
}

export interface BillingTransactionsResponse {
  transactions: BillingTransaction[];
  totals: { succeededCents30d: number; succeededCount30d: number; failedCount30d: number };
}

// ── Promo codes ──────────────────────────────────────────────────────────────

/** 2026-11-23: every code is a free subscription — `freeMonths` months, null = forever. */
export interface PromoCode {
  id: number;
  code: string;
  kind: 'FREE_SUBSCRIPTION';
  freeMonths: number | null;
  active: boolean;
  expiresAt: string | null;
  maxUses: number | null;
  usedCount: number;
  note: string | null;
  createdAt: string;
}

export interface PromoCodeInput {
  code: string;
  freeMonths: number | null;
  active: boolean;
  expiresAt: string | null;
  maxUses: number | null;
  note: string | null;
}

// ── Legacy per-Generate payments ─────────────────────────────────────────────

export type PaymentStatus = 'SUCCEEDED' | 'FREE' | 'REFUNDED';

/** One paid (or free) Generate. Brand + last 4 only — no card number is ever stored. */
export interface CustomerPayment {
  id: number;
  customerId: number;
  amountCents: number;
  listPriceCents: number;
  currency: string;
  promoCode: string | null;
  status: PaymentStatus;
  cardBrand: string | null;
  cardLast4: string | null;
  cardExpMonth: number | null;
  cardExpYear: number | null;
  receiptUrl: string | null;
  statementsQueued: number;
  stripePaymentIntentId: string | null;
  createdAt: string;
  customer: { id: number; name: string; email: string | null };
}

export interface CustomerPaymentsResponse {
  payments: CustomerPayment[];
  totalCents: number;
  paidCount: number;
}

export function fetchSubscriptionPlan(token: string): Promise<SubscriptionPlan> {
  return http({ url: `${API}/customer-billing/plan`, token, errorMessage: 'Could not load the plan' });
}

export function updateSubscriptionPlan(
  token: string,
  data: Partial<SubscriptionPlanInput>,
): Promise<SubscriptionPlan> {
  return http({
    method: 'PATCH',
    url: `${API}/customer-billing/plan`,
    data,
    token,
    errorMessage: 'Could not save the plan',
  });
}

export function fetchSubscriptions(token: string, status: SubscriptionFilter = 'all'): Promise<SubscriptionsResponse> {
  return http({
    url: `${API}/customer-billing/subscriptions?status=${status}`,
    token,
    errorMessage: 'Could not load subscriptions',
  });
}

export function fetchCustomerSubscription(token: string, customerId: number): Promise<CustomerSubscriptionRow> {
  return http({
    url: `${API}/customer-billing/subscriptions/${customerId}`,
    token,
    errorMessage: 'Could not load the subscription',
  });
}

/** A customer's own monthly limits: null = back to the plan's, absent = unchanged. */
export interface CustomerLimitInput {
  transactionLimit?: number | null;
  costLimitUsd?: number | null;
}

export function setCustomerLimit(
  token: string,
  customerId: number,
  data: CustomerLimitInput,
): Promise<CustomerSubscriptionRow> {
  return http({
    method: 'PATCH',
    url: `${API}/customer-billing/subscriptions/${customerId}/limit`,
    data,
    token,
    errorMessage: 'Could not save the limit',
  });
}

export function restartCustomerTrial(token: string, customerId: number): Promise<CustomerSubscriptionRow> {
  return http({
    method: 'POST',
    url: `${API}/customer-billing/subscriptions/${customerId}/restart-trial`,
    token,
    errorMessage: 'Could not restart the trial',
  });
}

export function fetchBillingTransactions(
  token: string,
  opts: { status?: BillingTransactionStatus | null; customerId?: number } = {},
): Promise<BillingTransactionsResponse> {
  const q = new URLSearchParams();
  if (opts.status) q.set('status', opts.status);
  if (opts.customerId) q.set('customerId', String(opts.customerId));
  const qs = q.toString();
  return http({
    url: `${API}/customer-billing/transactions${qs ? `?${qs}` : ''}`,
    token,
    errorMessage: 'Could not load transactions',
  });
}

export function fetchPromoCodes(token: string): Promise<PromoCode[]> {
  return http({ url: `${API}/customer-billing/promo-codes`, token, errorMessage: 'Could not load promo codes' });
}

export function savePromoCode(
  token: string,
  data: Partial<PromoCodeInput> & { id?: number },
): Promise<PromoCode> {
  const { id, ...body } = data;
  return http({
    method: id ? 'PATCH' : 'POST',
    url: id ? `${API}/customer-billing/promo-codes/${id}` : `${API}/customer-billing/promo-codes`,
    data: body,
    token,
    errorMessage: 'Could not save the promo code',
  });
}

export async function deletePromoCode(token: string, id: number): Promise<void> {
  await http({
    method: 'DELETE',
    url: `${API}/customer-billing/promo-codes/${id}`,
    token,
    errorMessage: 'Could not delete the promo code',
  });
}

export function fetchCustomerPayments(
  token: string,
  customerId?: number,
): Promise<CustomerPaymentsResponse> {
  const q = customerId ? `?customerId=${customerId}` : '';
  return http({ url: `${API}/customer-billing/payments${q}`, token, errorMessage: 'Could not load payments' });
}

/** "$3.20" — what a customer cost us, always USD. */
export function usd(n: number): string {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** "$12.50" in the price's own currency. */
export function money(cents: number, currency = 'cad'): string {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: currency.toUpperCase(),
    currencyDisplay: 'narrowSymbol',
  }).format(cents / 100);
}
