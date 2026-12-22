import { UserX } from 'lucide-react';
import { usd } from '@/api/aiCosts';
import { COST_TYPE, COST_TYPES, type CostType, type CustomerTotalCost } from '@/api/costs';
import { TableCell, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { CustomerAvatar } from '@/components/Customers/CustomerAvatar';
import { detail } from './cost-detail';

interface CostRowProps {
  c: CustomerTotalCost;
  type: CostType | null;
  top: number;
  onOpen: () => void;
}

export function CostRow({
  c,
  type,
  top,
  onOpen,
}: CostRowProps) {
  const cost = type ? c[type].costUsd : c.costUsd;
  const unpriced = type ? c[type].unpriced : c.unpriced;
  const width = top > 0 ? Math.max(2, (cost / top) * 100) : 0;
  return (
    <TableRow className={cn(c.customerId !== null && 'cursor-pointer')} onClick={onOpen}>
      <TableCell>
        <div className="flex items-center gap-3">
          {c.customerId !== null ? (
            <CustomerAvatar name={c.name} url={c.avatarUrl} />
          ) : (
            <span className="bg-muted text-muted-foreground flex size-8 items-center justify-center rounded-full">
              <UserX size={14} />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {c.name}
              {c.deleted && <span className="text-muted-foreground ml-1.5 text-xs font-normal">(deleted)</span>}
            </p>
            {(c.email || c.phone) && <p className="text-muted-foreground truncate text-xs">{c.email ?? c.phone}</p>}
          </div>
        </div>
      </TableCell>
      {type ? (
        <TableCell className="text-muted-foreground hidden text-right text-xs tabular-nums sm:table-cell">
          {detail(c, type)}
        </TableCell>
      ) : (
        COST_TYPES.map((t) => (
          <TableCell key={t} className="hidden text-right tabular-nums md:table-cell">
            {c[t].count || c[t].costUsd ? (
              <span className={cn(!c[t].costUsd && 'text-muted-foreground')}>{usd(c[t].costUsd)}</span>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </TableCell>
        ))
      )}
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-3">
          <div className="bg-muted hidden h-1.5 w-24 overflow-hidden rounded-full md:flex">
            {type ? (
              <div className={cn('h-full rounded-full', COST_TYPE[type].bar)} style={{ width: `${width}%` }} />
            ) : (
              <div className="flex h-full" style={{ width: `${width}%` }}>
                {COST_TYPES.map((t) =>
                  c[t].costUsd > 0 ? (
                    <div
                      key={t}
                      className={cn('h-full', COST_TYPE[t].bar)}
                      style={{ width: `${(c[t].costUsd / c.costUsd) * 100}%` }}
                      title={`${COST_TYPE[t].label}: ${usd(c[t].costUsd)}`}
                    />
                  ) : null,
                )}
              </div>
            )}
          </div>
          <span className="font-semibold tabular-nums">{usd(cost)}</span>
        </div>
        {unpriced > 0 && <p className="text-[11px] text-amber-700">+{unpriced} unpriced</p>}
      </TableCell>
    </TableRow>
  );
}
