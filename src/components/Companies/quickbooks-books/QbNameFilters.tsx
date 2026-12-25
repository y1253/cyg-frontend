import { Button } from '@/components/ui/button';
import type { QbNameFilter } from '@/api/quickbooksBooks';

const TYPES: Array<{ key: QbNameFilter['type']; label: string }> = [
  { key: undefined, label: 'All' },
  { key: 'Customer', label: 'Customers' },
  { key: 'Vendor', label: 'Suppliers' },
  { key: 'Employee', label: 'Employees' },
  { key: 'none', label: 'No name' },
];
const STATUS: Array<{ key: QbNameFilter['active']; label: string }> = [
  { key: undefined, label: 'Active and inactive' },
  { key: 'yes', label: 'Active names' },
  { key: 'no', label: 'Inactive names' },
];

function Choices<T extends string | undefined>({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: Array<{ key: T; label: string }>;
  value: T;
  onChange: (key: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {choices.map((c) => (
        <Button
          key={c.label}
          type="button"
          size="sm"
          variant={value === c.key ? 'default' : 'outline'}
          aria-pressed={value === c.key}
          onClick={() => onChange(c.key)}
        >
          {c.label}
        </Button>
      ))}
    </div>
  );
}

/** step11: customers / suppliers / employees, and active or not in QuickBooks. */
export function QbNameFilters({
  value,
  onChange,
  noName = false,
}: {
  value: QbNameFilter;
  onChange: (value: QbNameFilter) => void;
  /** Offer "No name" too. */
  noName?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Choices
        label="Type of name"
        choices={noName ? TYPES : TYPES.filter((t) => t.key !== 'none')}
        value={value.type}
        onChange={(type) =>
          // Without a name there is nothing active or inactive.
          onChange(type === 'none' ? { type } : { ...value, type })
        }
      />
      {value.type !== 'none' && (
        <Choices
          label="Active in QuickBooks"
          choices={STATUS}
          value={value.active}
          onChange={(active) => onChange({ ...value, active })}
        />
      )}
    </div>
  );
}
