import { compact, type CostTotals } from '@/api/aiCosts';
import { CostBarRow } from './CostBarRow';

interface CostBreakdownProps {
  title: string;
  rows: (CostTotals & { label: string; mono?: boolean })[];
  total: number;
}

/** One AI cost breakdown on the customer page (by what the AI did / by model). */
export function CostBreakdown({ title, rows, total }: CostBreakdownProps) {
  return (
    <div className="grid gap-2">
      <p className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">{title}</p>
      <ul className="grid gap-2.5">
        {rows.map(r => (
          <CostBarRow
            key={r.label}
            label={<span className={r.mono ? 'truncate font-mono text-xs' : 'truncate'}>{r.label}</span>}
            costUsd={r.costUsd}
            total={total}
            detail={
              <>
                {r.calls.toLocaleString()} calls · {compact(r.tokens)}
              </>
            }
          />
        ))}
      </ul>
    </div>
  );
}
