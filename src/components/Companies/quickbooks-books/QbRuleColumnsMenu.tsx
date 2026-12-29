import { Columns3 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { QbRuleColumn } from './qb-rule-columns';

/** Request #60: which of the field columns the Rules list shows (kept per viewer). */
export function QbRuleColumnsMenu({
  columns,
  hidden,
  onChange,
}: {
  columns: QbRuleColumn[];
  hidden: ReadonlySet<string>;
  onChange: (hidden: Set<string>) => void;
}) {
  if (!columns.length) return null;
  const toggle = (key: string) => {
    const next = new Set(hidden);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange(next);
  };
  return (
    <Popover>
      <PopoverTrigger className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-background px-2.5 text-xs font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground">
        <Columns3 className="size-3.5" /> Columns
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60">
        <p className="text-xs text-muted-foreground">
          What the transactions of each name carry in QuickBooks.
        </p>
        <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
          {columns.map((c) => (
            <label key={c.key} className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox checked={!hidden.has(c.key)} onCheckedChange={() => toggle(c.key)} />
              <span className="truncate">{c.label}</span>
            </label>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
