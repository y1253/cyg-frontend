import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** YYYY-MM-DD, `years` back from today (local). */
function yearsAgo(years: number): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return d.toLocaleDateString('en-CA');
}

const PERIODS = [
  { key: '1y', label: 'Last year', since: () => yearsAgo(1) },
  { key: '2y', label: 'Last 2 years', since: () => yearsAgo(2) },
  { key: 'date', label: 'From a date', since: () => null },
  { key: 'all', label: 'Everything', since: () => null },
] as const;

type PeriodKey = (typeof PERIODS)[number]['key'];

const OLD_HINT =
  'Older history is often messy. Only transactions from this date on are read. The rest is done for you: a payee filed under several categories is split into sub-names (its QuickBooks payee becomes “name-mix”), QuickBooks wins over the customer’s own rules, and QuickBooks’ history is fixed to match.';

export function PeriodStep({
  busy,
  label = 'Clean up and learn from QuickBooks transactions since when?',
  hint = OLD_HINT,
  action = 'Read QuickBooks',
  onStart,
}: {
  busy: boolean;
  label?: string;
  hint?: string;
  action?: string;
  onStart: (since: string | null) => void;
}) {
  const [period, setPeriod] = useState<PeriodKey>('1y');
  const [date, setDate] = useState(yearsAgo(1));
  const since =
    period === 'date' ? date || null : PERIODS.find((p) => p.key === period)!.since();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Label>{label}</Label>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PERIODS.map((p) => (
          <Button
            key={p.key}
            type="button"
            variant={period === p.key ? 'default' : 'outline'}
            onClick={() => setPeriod(p.key)}
          >
            {p.label}
          </Button>
        ))}
      </div>
      {period === 'date' && (
        <div className="flex max-w-xs flex-col gap-1.5">
          <Label htmlFor="qbo-since">From</Label>
          <Input
            id="qbo-since"
            type="date"
            value={date}
            max={new Date().toLocaleDateString('en-CA')}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      )}
      <div>
        <Button
          disabled={busy || (period === 'date' && !date)}
          onClick={() => onStart(period === 'all' ? null : since)}
        >
          {busy && <Loader2 className="size-4 animate-spin" />} {action}
        </Button>
      </div>
    </div>
  );
}
