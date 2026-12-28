import { usd, type CostOf } from '@/api/customerBilling';
import { cn } from '@/lib/utils';

/** "$3.20 / $10.00" — what the customer cost us; red at (or past) the limit, amber from 80%. */
export function CostChip({ usedUsd, limitUsd }: CostOf) {
  const reached = usedUsd >= limitUsd;
  const near = !reached && usedUsd >= limitUsd * 0.8;
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums',
        reached
          ? 'border-red-200 bg-red-50 text-red-700'
          : near
            ? 'border-amber-200 bg-amber-50 text-amber-800'
            : 'border-slate-200 bg-slate-50 text-slate-700',
      )}
    >
      {usd(usedUsd)} / {usd(limitUsd)}
    </span>
  );
}
