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

/** A class, location, customer or tax code — or none. Hidden when QuickBooks has no such list. */
export function QbOptionSelect({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string;
  label: string;
  options: QbOption[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  if (!options.length) return null;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select
        items={{ [NONE]: 'None', ...selectItems(options, (o) => o.id, (o) => o.name) }}
        value={value ?? NONE}
        onValueChange={(v) => onChange(!v || v === NONE ? null : v)}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          <SelectItem value={NONE}>None</SelectItem>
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
