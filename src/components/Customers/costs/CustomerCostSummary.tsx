import type { ReactNode } from 'react';
import { Bot, Coins, MessageCircle, MessageSquareText, PhoneCall } from 'lucide-react';
import { usd } from '@/api/aiCosts';
import { COST_TYPE, type CostType } from '@/api/costs';
import { useCustomerUsage } from '@/hooks/customers/useCustomerUsage';
import { CostPeriodSelect } from './CostPeriodSelect';
import { CostStat } from './CostStat';
import { rangeOf, type CostPeriod } from './cost-period';

const ICON: Record<CostType, ReactNode> = {
  ai: <Bot size={16} />,
  sms: <MessageSquareText size={16} />,
  whatsapp: <MessageCircle size={16} />,
  calls: <PhoneCall size={16} />,
};

/** The customer page's cost strip (2026-12-25): what this customer cost us, in total and by type. */
export function CustomerCostSummary({
  customerId,
  period,
  onPeriodChange,
}: {
  customerId: number;
  period: CostPeriod;
  onPeriodChange: (p: CostPeriod) => void;
}) {
  const { data: t, isError, error } = useCustomerUsage(customerId, rangeOf(period));
  const counted = (k: CostType) => {
    if (!t) return '';
    if (k === 'ai') return `${t.ai.count.toLocaleString()} requests`;
    if (k === 'calls') return `${t.calls.count.toLocaleString()} calls · ${t.calls.minutes.toLocaleString()} min`;
    return `${t[k].count.toLocaleString()} messages`;
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Cost to us</h2>
        <CostPeriodSelect value={period} onChange={onPeriodChange} triggerClassName="h-8 w-40 text-xs" />
      </div>
      {isError ? (
        <p className="text-destructive text-sm">{error.message}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <CostStat
            icon={<Coins size={16} />}
            label={t?.unpriced ? `Total · ${t.unpriced} not priced yet` : 'Total'}
            value={t ? usd(t.costUsd) : '…'}
            tone="bg-indigo-50 text-indigo-700"
          />
          {(['ai', 'sms', 'whatsapp', 'calls'] as const).map((k) => (
            <CostStat
              key={k}
              icon={ICON[k]}
              label={t ? `${COST_TYPE[k].label} · ${counted(k)}` : COST_TYPE[k].label}
              value={t ? usd(t[k].costUsd) : '…'}
              tone={COST_TYPE[k].tone}
            />
          ))}
        </div>
      )}
    </section>
  );
}
