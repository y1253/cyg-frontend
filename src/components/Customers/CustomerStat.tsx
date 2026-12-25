import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/** One figure above the Customers list. `value` null = still loading. */
export function CustomerStat({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: number | null;
  tone: string;
}) {
  return (
    <Card className="py-0">
      <CardContent className="flex items-center gap-3 p-4">
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', tone)}>{icon}</span>
        <div className="min-w-0">
          {value === null ? (
            <div className="bg-muted h-6 w-14 animate-pulse rounded" />
          ) : (
            <p className="text-xl leading-tight font-semibold tabular-nums">{value.toLocaleString()}</p>
          )}
          <p className="text-muted-foreground truncate text-xs">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
