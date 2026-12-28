import type { LimitBy } from '@/api/customerBilling';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { PlanField } from './plan-fields';

interface PlanSectionProps {
  title: string;
  hint: string;
  limitBy: LimitBy;
  onLimitBy: (v: LimitBy) => void;
  /** The fields of the chosen limit only. */
  fields: PlanField[];
  text: (k: PlanField['key']) => string;
  problem: (k: PlanField['key']) => string | undefined;
  onText: (k: PlanField['key'], v: string) => void;
}

const CHOICES: { key: LimitBy; label: string }[] = [
  { key: 'USAGE', label: 'Limit by usage' },
  { key: 'COST', label: 'Limit by cost' },
];

/** One group of customers on the Plan card: limited by usage or by cost, and that limit's fields. */
export function PlanSection({ title, hint, limitBy, onLimitBy, fields, text, problem, onText }: PlanSectionProps) {
  return (
    <section aria-label={title} className="grid content-start gap-4 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold">{title}</h4>
          <p className="text-muted-foreground text-xs">{hint}</p>
        </div>
        <div role="group" aria-label={`${title}: limit by`} className="bg-muted inline-flex rounded-lg p-[3px]">
          {CHOICES.map(c => (
            <Button
              key={c.key}
              type="button"
              size="sm"
              variant="ghost"
              aria-pressed={limitBy === c.key}
              onClick={() => onLimitBy(c.key)}
              className={cn('h-7', limitBy === c.key ? 'bg-background hover:bg-background shadow-sm' : 'text-muted-foreground')}
            >
              {c.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {fields.map(f => (
          <div key={f.key} className="grid content-start gap-1.5">
            <Label htmlFor={`plan-${f.key}`}>{f.label}</Label>
            <div className="relative">
              {f.money && (
                <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm">$</span>
              )}
              <Input
                id={`plan-${f.key}`}
                inputMode={f.money ? 'decimal' : 'numeric'}
                value={text(f.key)}
                onChange={e => onText(f.key, e.target.value)}
                className={cn('tabular-nums', f.money && 'pl-7', f.suffix && 'pr-7')}
              />
              {f.suffix && (
                <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm">
                  {f.suffix}
                </span>
              )}
            </div>
            <p className={problem(f.key) ? 'text-destructive text-xs' : 'text-muted-foreground text-xs'}>
              {problem(f.key) ?? f.hint}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
