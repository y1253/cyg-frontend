import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Globe } from 'lucide-react';
import { CUSTOMER_SITE_GROUPS, CUSTOMER_SITE_TABS, groupOf, tabHref, type CustomerSiteTab } from './customer-site-tabs';
import { useAiRulePendingCount } from '@/hooks/ai-review/useAiRulePendingCount';
import { useFeatureRequestOpenCount } from '@/hooks/feature-requests/useFeatureRequestOpenCount';
import { cn } from '@/lib/utils';

/**
 * The frame every Customer-site page sits in (2026-12-25: a slim header instead of the old
 * tall indigo band). A small indigo mark names cygfinance.com; the four groups are
 * underlined tabs (links, so a customer's detail page keeps them) and the open group's pages
 * are small pills under them — nothing scrolls sideways. Indigo is used only here and on its
 * sidebar entry — the rest of the staff app is teal.
 */
export function CustomerSiteShell({
  active,
  blurb,
  children,
}: {
  /** The highlighted tab; null on a page under one (a customer's detail). */
  active: CustomerSiteTab | null;
  blurb?: string;
  children: ReactNode;
}) {
  // AI rules waiting for review — the Rules pill (and the AI assistant tab) carry the count.
  const pending = useAiRulePendingCount().data ?? 0;
  // step12e: feature requests nobody has looked at yet.
  // step11 (2026-12-28): plus askers' private replies no admin opened yet.
  const counts = useFeatureRequestOpenCount().data;
  const openRequests = (counts?.count ?? 0) + (counts?.unreadChats ?? 0);
  // A customer's detail page (active null) sits under Customers.
  const group = groupOf(active ?? 'customers');
  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
          <Globe size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-tight font-semibold tracking-tight">Customer site</h2>
          {blurb && <p className="text-muted-foreground truncate text-sm">{blurb}</p>}
        </div>
        <a
          href="https://cygfinance.com"
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium hover:bg-indigo-50 hover:text-indigo-700"
        >
          cygfinance.com
          <ExternalLink size={12} />
        </a>
      </header>

      <nav className="mb-4 flex flex-wrap gap-x-1 border-b">
        {CUSTOMER_SITE_GROUPS.map((g) => {
          const count = g.key === 'ai' ? pending + openRequests : 0;
          const on = group.key === g.key;
          return (
            <Link
              key={g.key}
              to={tabHref(g.tabs[0])}
              replace={active !== null}
              className={cn(
                '-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                on
                  ? 'border-indigo-600 text-indigo-700'
                  : 'text-muted-foreground hover:text-foreground border-transparent hover:border-indigo-200',
              )}
            >
              {g.icon}
              {g.label}
              {count > 0 && <CountBadge n={count} />}
            </Link>
          );
        })}
      </nav>

      {active !== null && group.tabs.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-1.5">
          {group.tabs.map((key) => {
            const t = CUSTOMER_SITE_TABS.find((x) => x.key === key)!;
            const count = key === 'ai' ? pending : key === 'requests' ? openRequests : 0;
            return (
              <Link
                key={key}
                to={tabHref(key)}
                replace
                className={cn(
                  'flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
                  active === key
                    ? 'bg-indigo-600 text-white'
                    : 'text-muted-foreground hover:text-foreground bg-muted/60 hover:bg-indigo-50',
                )}
              >
                {t.icon}
                {t.label}
                {count > 0 && <CountBadge n={count} />}
              </Link>
            );
          })}
        </div>
      )}
      {children}
    </div>
  );
}

function CountBadge({ n }: { n: number }) {
  return (
    <span className="rounded-full bg-amber-400 px-1.5 text-[11px] leading-[18px] font-semibold text-amber-950">
      {n}
    </span>
  );
}
