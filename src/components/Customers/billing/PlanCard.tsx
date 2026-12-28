import { useState } from 'react';
import { Check, Gauge, Loader2 } from 'lucide-react';
import type { SubscriptionPlanInput } from '@/api/customerBilling';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useSubscriptionPlan } from '@/hooks/billing/useSubscriptionPlan';
import { useUpdateSubscriptionPlan } from '@/hooks/billing/useUpdateSubscriptionPlan';
import { fmtDateTime } from '../customer-format';
import { amountOf, wholeOf } from './limit-input';
import { PAID_FIELDS, TRIAL_FIELDS, type PlanField } from './plan-fields';
import { PlanSection } from './PlanSection';

/** Shown while the plan loads, and the first-read defaults. */
const DEFAULTS: SubscriptionPlanInput = {
  monthlyTransactionLimit: 30_000,
  warnPercent: 80,
  trialTransactions: 100,
  trialTexts: 15,
  trialCallMinutes: 20,
  trialLimitBy: 'USAGE',
  paidLimitBy: 'USAGE',
  trialCostUsd: 2,
  monthlyCostUsd: 10,
};

type Field = PlanField['key'];

/**
 * ADMIN: what limits the free trial and what limits paid customers — each by usage (counts)
 * or by cost (what they cost us in USD), 2026-12-28. The customer API reads the row on every
 * check, so a save is live within a minute.
 */
export function PlanCard() {
  const plan = useSubscriptionPlan();
  const save = useUpdateSubscriptionPlan();
  const [draft, setDraft] = useState<Partial<Record<Field, string>>>({});
  const [modes, setModes] = useState<Partial<Pick<SubscriptionPlanInput, 'trialLimitBy' | 'paidLimitBy'>>>({});
  const [saved, setSaved] = useState(false);

  const current = plan.data ?? DEFAULTS;
  const trialLimitBy = modes.trialLimitBy ?? current.trialLimitBy;
  const paidLimitBy = modes.paidLimitBy ?? current.paidLimitBy;
  const trialFields = TRIAL_FIELDS[trialLimitBy];
  const paidFields = PAID_FIELDS[paidLimitBy];

  // Only the fields on screen count: a draft of the other choice is neither checked nor saved.
  const problems: Partial<Record<Field, string>> = {};
  const changes: Partial<SubscriptionPlanInput> = {};
  for (const f of [...trialFields, ...paidFields]) {
    const raw = draft[f.key];
    if (raw === undefined) continue;
    const n = f.money ? amountOf(raw, f.min, f.max) : wholeOf(raw, f.min, f.max);
    if (n === null)
      problems[f.key] = f.money
        ? `An amount from $${f.min} to $${f.max.toLocaleString()}, to the cent`
        : `A whole number from ${f.min.toLocaleString()} to ${f.max.toLocaleString()}`;
    else if (n !== current[f.key]) changes[f.key] = n;
  }
  if (trialLimitBy !== current.trialLimitBy) changes.trialLimitBy = trialLimitBy;
  if (paidLimitBy !== current.paidLimitBy) changes.paidLimitBy = paidLimitBy;
  const invalid = Object.keys(problems).length > 0;
  const dirty = Object.keys(changes).length > 0;

  const reset = () => {
    setDraft({});
    setModes({});
  };
  const fieldProps = {
    text: (k: Field) => draft[k] ?? String(current[k]),
    problem: (k: Field) => problems[k],
    onText: (k: Field, v: string) => {
      setDraft(d => ({ ...d, [k]: v }));
      setSaved(false);
    },
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (invalid || !dirty) return;
    setSaved(false);
    save.mutate(changes, {
      onSuccess: () => {
        reset();
        setSaved(true);
      },
    });
  };

  return (
    <Card className="py-0">
      <CardContent className="p-5">
        <div className="mb-4 flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Gauge size={18} />
          </span>
          <div>
            <h3 className="font-semibold">Plan</h3>
            <p className="text-muted-foreground text-sm">
              Limit the free trial and paid customers by usage or by what they cost us. In cost mode customers see only a
              percent, never dollars. Live on cygfinance.com about a minute after you save.
            </p>
          </div>
        </div>

        {plan.isLoading ? (
          <div className="bg-muted h-24 animate-pulse rounded-lg" />
        ) : (
          <form onSubmit={submit} className="grid gap-4">
            <div className="grid gap-4 xl:grid-cols-2">
              <PlanSection
                title="Free trial"
                hint={
                  trialLimitBy === 'COST'
                    ? 'It ends once the customer cost us this much (AI, texts and calls).'
                    : 'It ends as soon as any one of these is used up.'
                }
                limitBy={trialLimitBy}
                onLimitBy={v => {
                  setModes(m => ({ ...m, trialLimitBy: v }));
                  setSaved(false);
                }}
                fields={trialFields}
                {...fieldProps}
              />
              <PlanSection
                title="Paid customers"
                hint={
                  paidLimitBy === 'COST'
                    ? 'At the limit, everything that costs waits until the 1st. Their books stay open.'
                    : 'At the limit, new transactions wait until the 1st.'
                }
                limitBy={paidLimitBy}
                onLimitBy={v => {
                  setModes(m => ({ ...m, paidLimitBy: v }));
                  setSaved(false);
                }}
                fields={paidFields}
                {...fieldProps}
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={!dirty || invalid || save.isPending} className="gap-2">
                {save.isPending && <Loader2 size={14} className="animate-spin" />}
                Save plan
              </Button>
              {dirty && (
                <Button type="button" variant="ghost" onClick={reset}>
                  Undo changes
                </Button>
              )}
              {saved && !dirty && (
                <span className="flex items-center gap-1 text-sm text-emerald-700">
                  <Check size={14} /> Saved — live on cygfinance.com
                </span>
              )}
              {save.error && <span className="text-destructive text-sm">{save.error.message}</span>}
              {plan.data && (
                <span className="text-muted-foreground ml-auto text-xs">Last changed {fmtDateTime(plan.data.updatedAt)}</span>
              )}
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
