import type { TrialUsage } from '@/api/customerBilling';
import { cn } from '@/lib/utils';
import { TRIAL_ITEM_LABEL, num } from './billing-format';

interface TrialUsageListProps {
  trial: TrialUsage;
  bars?: boolean;
}

/** The three trial allowances, compact (a table cell) or as bars (the customer page). */
export function TrialUsageList({ trial, bars = false }: TrialUsageListProps) {
  const items = (['transactions', 'texts', 'callMinutes'] as const).map(k => ({ k, ...trial[k] }));
  if (!bars)
    return (
      <div className="flex flex-col gap-0.5 text-xs whitespace-nowrap">
        {items.map(i => (
          <span key={i.k} className={cn('tabular-nums', i.used >= i.limit ? 'font-medium text-red-700' : 'text-muted-foreground')}>
            {TRIAL_ITEM_LABEL[i.k]} {num(i.used)}/{num(i.limit)}
          </span>
        ))}
      </div>
    );
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map(i => {
        const pct = i.limit > 0 ? Math.min(100, (i.used / i.limit) * 100) : 100;
        const out = i.used >= i.limit;
        return (
          <div key={i.k} className="grid gap-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-muted-foreground">{TRIAL_ITEM_LABEL[i.k]}</span>
              <span className={cn('tabular-nums', out ? 'font-semibold text-red-700' : 'font-medium')}>
                {num(i.used)} / {num(i.limit)}
              </span>
            </div>
            <div className="bg-muted h-1.5 overflow-hidden rounded-full">
              <div className={cn('h-full rounded-full', out ? 'bg-red-500' : 'bg-violet-500')} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
