interface CompanyStatsProps {
  openCount: number;
  importantCount: number;
  /** Open todos 25+ days overdue. */
  urgentCount: number;
  /** Uncompleted mailbox items, or null when the company has no mailbox connected. */
  uncompletedCount: number | null;
  /** The collapsed header shows one line of text instead of the four tiles. */
  compact?: boolean;
}

// ─── Header stats ─────────────────────────────────────────────────────────────

export function CompanyStats({
  openCount,
  importantCount,
  urgentCount,
  uncompletedCount,
  compact = false,
}: CompanyStatsProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-4 py-0.5 text-xs">
        <span className="font-medium text-foreground">{openCount} open</span>
        <span className="text-amber-600 font-medium">{importantCount} important</span>
        <span className="text-purple-600 font-medium">
          {urgentCount} overdue 25d
        </span>
        {uncompletedCount !== null && (
          <span className="text-red-600 font-medium">
            {uncompletedCount} uncompleted
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 mb-4 sm:gap-3 lg:grid-cols-4">
      <div className="rounded-lg border bg-background px-4 py-3 text-center">
        <p className="text-2xl font-bold">{openCount}</p>
        <p className="text-xs text-muted-foreground mt-0.5">Open Tasks</p>
      </div>
      <div className="rounded-lg border bg-background px-4 py-3 text-center">
        <p className="text-2xl font-bold text-amber-600">{importantCount}</p>
        <p className="text-xs text-muted-foreground mt-0.5">Important</p>
      </div>
      <div className="rounded-lg border bg-background px-4 py-3 text-center">
        <p className="text-2xl font-bold text-purple-600">
          {urgentCount}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">Overdue 25 days</p>
      </div>
      <div className="rounded-lg border bg-background px-4 py-3 text-center">
        <p className="text-2xl font-bold text-red-600">
          {uncompletedCount ?? '—'}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">Uncompleted</p>
      </div>
    </div>
  );
}
