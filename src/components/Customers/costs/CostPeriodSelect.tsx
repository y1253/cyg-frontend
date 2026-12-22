import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PERIOD_LABEL, type CostPeriod } from './cost-period';

interface CostPeriodSelectProps {
  value: CostPeriod;
  onChange: (period: CostPeriod) => void;
  /** The trigger's size: the Costs tab's is wider than the customer page cards'. */
  triggerClassName: string;
}

/** The period picker of the cost views (this month, last month, …). */
export function CostPeriodSelect({ value, onChange, triggerClassName }: CostPeriodSelectProps) {
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v as CostPeriod)}>
      <SelectTrigger className={triggerClassName}>
        <SelectValue>{(v: CostPeriod) => PERIOD_LABEL[v]}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(PERIOD_LABEL) as CostPeriod[]).map((p) => (
          <SelectItem key={p} value={p}>
            {PERIOD_LABEL[p]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
