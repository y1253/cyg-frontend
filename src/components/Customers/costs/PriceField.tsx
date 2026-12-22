import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface PriceFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** The unit under the input ("$ per 1M tokens"). */
  hint: string;
}

/** One price input of the price dialogs: label, a decimal input, the unit under it. */
export function PriceField({ id, label, value, onChange, hint }: PriceFieldProps) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} inputMode="decimal" value={value} onChange={e => onChange(e.target.value)} placeholder="—" />
      <p className="text-muted-foreground text-[11px]">{hint}</p>
    </div>
  );
}
