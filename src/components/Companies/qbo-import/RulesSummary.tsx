import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { type ImportSnapshot } from '@/api/qboImport';
import { cn } from '@/lib/utils';

export function RulesSummary({
  names,
  descriptions,
}: {
  names: ImportSnapshot['names'];
  descriptions: ImportSnapshot['descriptions'];
}) {
  const [open, setOpen] = useState(false);
  const shown = useMemo(() => names.slice(0, 300), [names]);
  return (
    <section className="flex flex-col gap-2">
      <button
        type="button"
        className="flex items-center gap-1 self-start text-sm font-semibold"
        onClick={() => setOpen((o) => !o)}
      >
        <ChevronDown className={cn('size-4 transition-transform', !open && '-rotate-90')} />
        Rules to save: {names.length} name{names.length === 1 ? '' : 's'},{' '}
        {descriptions.length} description{descriptions.length === 1 ? '' : 's'}
      </button>
      {open && (
        <div className="flex flex-col gap-3 rounded-md border p-3 text-xs">
          <ul className="flex flex-col gap-1">
            {shown.map((n) => (
              <li key={n.id}>
                <span className="font-medium">{n.payee}</span>
                {n.split
                  ? ` → sub-names (${n.categories.map((c) => c.category).join(', ')}) · QuickBooks: ${n.payee}-mix`
                  : n.category && !n.keepCategory
                    ? ` → ${n.category}`
                    : ''}
                {n.aliases.length > 0 && (
                  <span className="text-muted-foreground"> · renames {n.aliases.join(', ')}</span>
                )}
              </li>
            ))}
            {names.length > shown.length && (
              <li className="text-muted-foreground">…and {names.length - shown.length} more</li>
            )}
          </ul>
          {descriptions.length > 0 && (
            <ul className="flex flex-col gap-1 border-t pt-2">
              {descriptions.slice(0, 200).map((d) => (
                <li key={d.id}>
                  “{d.example}” → <span className="font-medium">{d.payee}</span>
                  {d.category ? ` / ${d.category}` : ''}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
