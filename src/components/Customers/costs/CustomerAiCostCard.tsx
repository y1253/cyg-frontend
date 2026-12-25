import { useState } from 'react';
import { Coins } from 'lucide-react';
import { FEATURE_LABEL, usd } from '@/api/aiCosts';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { useAiCustomerCost } from '@/hooks/costs/useAiCustomerCost';
import { CostBreakdown } from './CostBreakdown';
import { CostPeriodSelect } from './CostPeriodSelect';
import { rangeOf, type CostPeriod } from './cost-period';

/** Customer detail page (step12): what this customer cost in AI, by what it did and by model. */
export function CustomerAiCostCard({
  customerId,
  period: shared,
}: {
  customerId: number;
  /** The customer page's period (2026-12-25); given = this card has no picker of its own. */
  period?: CostPeriod;
}) {
  const [own, setPeriod] = useState<CostPeriod>('month');
  const period = shared ?? own;
  const { data, isLoading, isError, error } = useAiCustomerCost(customerId, rangeOf(period));

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b py-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Coins size={14} className="text-muted-foreground" />
            AI cost
          </CardTitle>
          <p className="text-muted-foreground text-xs">What this customer's AI use cost us in OpenAI.</p>
        </div>
        <div className="flex items-center gap-3">
          {!shared && <CostPeriodSelect value={period} onChange={setPeriod} triggerClassName="h-8 w-36 text-xs" />}
          {data && (
            <div className="text-right">
              <p className="text-lg leading-tight font-semibold tabular-nums">{usd(data.total.costUsd)}</p>
              <p className="text-muted-foreground text-xs">{data.total.calls.toLocaleString()} calls</p>
            </div>
          )}
        </div>
      </CardHeader>
      {isLoading ? (
        <div className="p-4">
          <div className="bg-muted h-12 animate-pulse rounded-md" />
        </div>
      ) : isError ? (
        <p className="text-destructive p-6 text-center text-sm">{error.message}</p>
      ) : !data?.total.calls ? (
        <p className="text-muted-foreground p-6 text-center text-sm">No AI use in this period.</p>
      ) : (
        <div className="grid gap-6 p-4 md:grid-cols-2">
          <CostBreakdown
            title="By what the AI did"
            rows={data.byFeature.map(f => ({ label: FEATURE_LABEL[f.feature] ?? f.feature, ...f }))}
            total={data.total.costUsd}
          />
          <CostBreakdown
            title="By model"
            rows={data.byModel.map(m => ({ label: m.model, mono: true, ...m }))}
            total={data.total.costUsd}
          />
          {data.total.unpriced > 0 && (
            <p className="text-xs text-amber-700 md:col-span-2">
              {data.total.unpriced} call{data.total.unpriced === 1 ? '' : 's'} used a model with no price yet (Customer
              site → AI costs → Model prices).
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
