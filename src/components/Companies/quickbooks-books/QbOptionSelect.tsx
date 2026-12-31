import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { QbOption } from '@/api/quickbooksBooks';
import { selectItems } from '@/lib/select-items';

const NONE = 'none';
const KEEP = 'keep';

/** A class, location, customer or tax code — or none. Hidden when QuickBooks has no such list. */
export function QbOptionSelect({
  id,
  label,
  options,
  value,
  keep,
  noNone = false,
  onChange,
}: {
  id: string;
  label: string;
  options: QbOption[];
  /** undefined = keep each line's own (with `keep`). */
  value: string | null | undefined;
  /** Request #88: the text of "leave it as it is", for a name whose lines differ. */
  keep?: string;
  /** It cannot be taken off. */
  noNone?: boolean;
  onChange: (id: string | null | undefined) => void;
}) {
  if (!options.length) return null;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select
        items={{ ...(keep ? { [KEEP]: keep } : {}), [NONE]: 'None', ...selectItems(options, (o) => o.id, (o) => o.name) }}
        value={keep && value === undefined ? KEEP : (value ?? NONE)}
        onValueChange={(v) => onChange(v === KEEP ? undefined : !v || v === NONE ? null : v)}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {keep && <SelectItem value={KEEP}>{keep}</SelectItem>}
          {!noNone && <SelectItem value={NONE}>None</SelectItem>}
          {options.map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {o.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
