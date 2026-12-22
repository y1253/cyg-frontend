import type { ReactNode } from 'react';
import { usd } from '@/api/aiCosts';

interface CostBarRowProps {
  /** The row's name, already styled by the caller. */
  label: ReactNode;
  costUsd: number;
  /** The whole the bar is a share of. */
  total: number;
  /** The small line right of the bar ("12 calls · 40K"). */
  detail: ReactNode;
}

/** One line of a cost breakdown on the customer page: name and cost, then its share as a bar. */
export function CostBarRow({ label, costUsd, total, detail }: CostBarRowProps) {
  return (
    <li className="grid gap-1">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        {label}
        <span className="shrink-0 font-medium tabular-nums">{usd(costUsd)}</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full">
          <div
            className="h-full rounded-full bg-emerald-500"
            style={{ width: `${total > 0 ? Math.max(1, (costUsd / total) * 100) : 0}%` }}
          />
        </div>
        <span className="text-muted-foreground w-28 shrink-0 text-right text-[11px] tabular-nums">{detail}</span>
      </div>
    </li>
  );
}
