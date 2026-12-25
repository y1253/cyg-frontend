import { useState } from 'react';
import { Bot, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { SearchInput } from '@/components/ui/SearchInput';
import { useDebounced } from '@/hooks/common/useDebounced';
import { useInfiniteSentinel } from '@/hooks/common/useInfiniteSentinel';
import { useCustomerAiCalls } from '@/hooks/customers/useCustomerAiCalls';
import { cn } from '@/lib/utils';
import { AI_CALL_GRID, CustomerAiCallRow } from './CustomerAiCallRow';
import { rangeOf, type CostPeriod } from './cost-period';

/**
 * Customer page → Usage (2026-12-25): every OpenAI request made for this customer — when,
 * what for, which model, tokens in / cached / out and what it cost — newest first, loaded 50
 * at a time as the list scrolls, searched on the server (model or feature).
 */
export function CustomerAiCallsCard({ customerId, period }: { customerId: number; period: CostPeriod }) {
  const [search, setSearch] = useState('');
  const q = useDebounced(search, 300);
  const pages = useCustomerAiCalls(customerId, q, rangeOf(period));
  const sentinel = useInfiniteSentinel<HTMLDivElement>(pages);
  const rows = pages.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-col gap-3 border-b py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Bot size={14} className="text-muted-foreground" />
            AI requests
          </CardTitle>
          <p className="text-muted-foreground text-xs">Every call to OpenAI made for this customer, newest first.</p>
        </div>
        <div className="sm:w-64">
          <SearchInput value={search} onChange={setSearch} placeholder="Search model or feature…" />
        </div>
      </CardHeader>

      {pages.isLoading ? (
        <div className="flex flex-col gap-2 p-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-muted h-11 animate-pulse rounded-md" />
          ))}
        </div>
      ) : pages.isError ? (
        <p className="text-destructive p-6 text-center text-sm">{pages.error.message}</p>
      ) : !rows.length ? (
        <p className="text-muted-foreground p-6 text-center text-sm">
          {q.trim() ? 'No requests match your search.' : 'No AI requests in this period.'}
        </p>
      ) : (
        <div className="max-h-[70vh] overflow-y-auto">
          <div
            className={cn(
              AI_CALL_GRID,
              'bg-muted/60 text-muted-foreground sticky top-0 z-10 px-4 py-2 text-[11px] font-medium tracking-wide uppercase backdrop-blur',
            )}
          >
            <span className="hidden md:block">When</span>
            <span>What for</span>
            <span className="hidden md:block">Model</span>
            <span className="hidden text-right md:block">In</span>
            <span className="hidden text-right md:block">Cached</span>
            <span className="hidden text-right md:block">Out</span>
            <span className="hidden text-right md:block">Time</span>
            <span className="text-right">Cost</span>
          </div>
          <div className="divide-y">
            {rows.map((r, i) => (
              <CustomerAiCallRow key={r.id} call={r} ref={i === rows.length - 1 ? sentinel : undefined} />
            ))}
          </div>
          {pages.isFetchingNextPage && (
            <p className="text-muted-foreground flex items-center justify-center gap-2 py-3 text-xs">
              <Loader2 size={13} className="animate-spin" /> Loading more…
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
