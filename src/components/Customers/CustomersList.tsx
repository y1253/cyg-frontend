import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, FileText, ListOrdered, Loader2, RotateCw, UserRound, Users2 } from 'lucide-react';
import type { CustomerSort } from '@/api/customers';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDebounced } from '@/hooks/common/useDebounced';
import { useInfiniteSentinel } from '@/hooks/common/useInfiniteSentinel';
import { useCustomersPage } from '@/hooks/customers/useCustomersPage';
import { cn } from '@/lib/utils';
import { CUSTOMER_ROW_GRID, CustomerListRow } from './CustomerListRow';
import { CustomerStat } from './CustomerStat';

const SORT_LABELS: Record<CustomerSort, string> = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  active: 'Most active',
};

/**
 * Every customer who signed up on the public site, 30 at a time (2026-12-25: searched,
 * sorted and paged on the server, the next page loading as the list nears the bottom).
 * Click one for their statements, usage and costs.
 */
export function CustomersList() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<CustomerSort>('newest');
  const q = useDebounced(search, 300);
  const pages = useCustomersPage(q, sort);
  const { data, isLoading, isError, error, refetch, isFetching, isFetchingNextPage } = pages;
  const sentinel = useInfiniteSentinel<HTMLButtonElement>(pages);

  const rows = data?.pages.flatMap((p) => p.items) ?? [];
  const stats = data?.pages[0]?.stats ?? null;
  const searching = q.trim() !== '';

  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <CustomerStat
          icon={<Users2 size={16} />}
          label="Customers"
          value={stats?.total ?? null}
          tone="bg-indigo-50 text-indigo-700"
        />
        <CustomerStat
          icon={<UserRound size={16} />}
          label="Signed up this month"
          value={stats?.thisMonth ?? null}
          tone="bg-sky-50 text-sky-700"
        />
        <CustomerStat
          icon={<FileText size={16} />}
          label="Statements uploaded"
          value={stats?.statements ?? null}
          tone="bg-violet-50 text-violet-700"
        />
        <CustomerStat
          icon={<ListOrdered size={16} />}
          label="Transactions read"
          value={stats?.transactions ?? null}
          tone="bg-amber-50 text-amber-700"
        />
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, email or phone…" />
          {isFetching && !isFetchingNextPage && !isLoading && (
            <Loader2
              size={14}
              className="text-muted-foreground absolute top-1/2 right-9 -translate-y-1/2 animate-spin"
            />
          )}
        </div>
        <Select value={sort} onValueChange={(v) => setSort((v as CustomerSort | null) ?? 'newest')}>
          <SelectTrigger className="w-40">
            <SelectValue>{(v: CustomerSort) => SORT_LABELS[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABELS) as CustomerSort[]).map((value) => (
              <SelectItem key={value} value={value}>
                {SORT_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-muted h-[68px] animate-pulse rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="bg-card rounded-xl border px-6 py-14 text-center">
          <AlertTriangle className="text-destructive mx-auto mb-2" size={28} />
          <p className="font-medium">Could not load customers</p>
          <p className="text-muted-foreground mt-1 text-sm">{error?.message}</p>
          <Button variant="outline" size="sm" className="mt-4" disabled={isFetching} onClick={() => void refetch()}>
            <RotateCw className={cn(isFetching && 'animate-spin')} />
            Try again
          </Button>
        </div>
      ) : !rows.length ? (
        <div className="bg-card rounded-xl border px-6 py-14 text-center">
          <Users2 className="text-muted-foreground mx-auto mb-2" size={28} />
          <p className="font-medium">{searching ? 'No customers match your search.' : 'No customers yet'}</p>
          {!searching && (
            <p className="text-muted-foreground mt-1 text-sm">
              They appear here when somebody signs up on cygfinance.com.
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <div
            className={cn(
              CUSTOMER_ROW_GRID,
              'text-muted-foreground px-4 text-[11px] font-medium tracking-wide uppercase',
            )}
          >
            <span>Customer</span>
            <span className="hidden lg:block">Sign-in</span>
            <span className="hidden lg:block">Signed up</span>
            <span className="hidden lg:block">Last login</span>
            <span className="hidden text-right lg:block">Statements</span>
            <span className="text-right">Rows</span>
            <span className="text-right">Total cost</span>
            <span className="hidden lg:block" />
          </div>
          {rows.map((c, i) => (
            <CustomerListRow
              key={c.id}
              ref={i === rows.length - 1 ? sentinel : undefined}
              customer={c}
              onOpen={() => navigate(`/admin/customers/${c.id}`)}
            />
          ))}
          {isFetchingNextPage && <div className="bg-muted h-[68px] animate-pulse rounded-xl" />}
          {!pages.hasNextPage && rows.length > 30 && (
            <p className="text-muted-foreground py-2 text-center text-xs">
              That's everyone — {rows.length.toLocaleString()} customers.
            </p>
          )}
        </div>
      )}
    </>
  );
}
