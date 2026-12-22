import type { UsedOf } from '@/api/customerBilling';
import { cn } from '@/lib/utils';
import { num } from './billing-format';

/** "used / limit" this month; red at (or past) the limit, amber from 80%. */
export function UsageChip({ used, limit }: UsedOf) {
  const reached = limit > 0 ? used >= limit : used > 0;
  const near = !reached && limit > 0 && used * 100 >= limit * 80;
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
      {num(used)} / {num(limit)}
    </span>
  );
}
