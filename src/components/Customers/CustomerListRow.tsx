import { forwardRef } from 'react';
import { ChevronRight } from 'lucide-react';
import { usd } from '@/api/aiCosts';
import type { CustomerListItem } from '@/api/customers';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { CustomerAvatar } from './CustomerAvatar';
import { AUTH_LABEL, CREATED_WITH_LABEL, fmtAgo, fmtDateTime } from './customer-format';

/**
 * The column grid shared by the list's header and its rows. Below `lg` only the customer,
 * the counts and the cost stay; the rest of the columns join at `lg`.
 */
export const CUSTOMER_ROW_GRID =
  'grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-6 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_5rem_5rem_6rem_1rem]';

/** One customer as a card of its own in the Customers list — click it for their page. */
export const CustomerListRow = forwardRef<HTMLButtonElement, { customer: CustomerListItem; onOpen: () => void }>(
  function CustomerListRow({ customer: c, onOpen }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        onClick={onOpen}
        className={cn(
          CUSTOMER_ROW_GRID,
          'bg-card w-full rounded-xl border px-4 py-3.5 text-left transition-all hover:border-indigo-200 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-indigo-500/40 focus-visible:outline-none',
          c.deletedAt && 'opacity-55',
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <CustomerAvatar name={c.name} url={c.avatarUrl} />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate font-medium">
              <span className="truncate">{c.name}</span>
              {c.deletedAt && (
                <Badge variant="outline" className="text-[10px]">
                  Deleted
                </Badge>
              )}
            </p>
            <p className="text-muted-foreground truncate text-xs">{c.email ?? c.phone ?? 'No email yet'}</p>
          </div>
        </div>

        <div className="hidden min-w-0 lg:block">
          <Badge variant="outline" className={c.authType === 'GOOGLE' ? 'border-sky-300 text-sky-700' : ''}>
            {AUTH_LABEL[c.authType]}
          </Badge>
          {c.createdWith && (
            <p className="text-muted-foreground mt-1 truncate text-[11px]">via {CREATED_WITH_LABEL[c.createdWith]}</p>
          )}
        </div>

        <div className="hidden min-w-0 lg:block">
          <p className="truncate text-sm">{fmtDateTime(c.createdAt)}</p>
          <p className="text-muted-foreground text-xs">{fmtAgo(c.createdAt)}</p>
        </div>

        <p className="text-muted-foreground hidden truncate text-sm lg:block">{fmtAgo(c.lastLoginAt)}</p>

        <div className="hidden text-right lg:block">
          <p className="text-sm tabular-nums">{c.statementCount.toLocaleString()}</p>
          <p className="text-muted-foreground text-[11px]">{c.lastUploadAt ? fmtAgo(c.lastUploadAt) : '—'}</p>
        </div>

        <p className="text-right text-sm tabular-nums">{c.transactionCount.toLocaleString()}</p>

        <p
          className={cn(
            'text-right text-sm font-medium tabular-nums',
            c.totalCostUsd > 0 ? 'text-foreground' : 'text-muted-foreground',
          )}
        >
          {usd(c.totalCostUsd)}
        </p>

        <ChevronRight size={16} className="text-muted-foreground hidden lg:block" />
      </button>
    );
  },
);
