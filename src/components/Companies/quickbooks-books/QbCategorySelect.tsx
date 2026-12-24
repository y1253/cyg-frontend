import { useMemo } from 'react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { QbOptions } from '@/api/quickbooksBooks';
import { TYPE_LABELS } from '@/components/Companies/account-type-labels';

const ORDER = ['EXPENSE', 'INCOME', 'ASSET', 'LIABILITY', 'EQUITY'];

/** One of the QuickBooks file's own categories, by section. */
export function QbCategorySelect({
  id,
  categories,
  value,
  onChange,
}: {
  id?: string;
  categories: QbOptions['categories'];
  value: string | null;
  onChange: (category: string) => void;
}) {
  const groups = useMemo(
    () =>
      ORDER.map((type) => ({ type, list: categories.filter((c) => c.type === type) })).filter(
        (g) => g.list.length,
      ),
    [categories],
  );
  const labels = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.name, c.name])),
    [categories],
  );
  return (
    <Select items={labels} value={value} onValueChange={(v) => v && onChange(v)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder="Choose a category" />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {groups.map(({ type, list }) => (
          <SelectGroup key={type}>
            <SelectLabel>{TYPE_LABELS[type] ?? type}</SelectLabel>
            {list.map((c) => (
              <SelectItem key={c.name} value={c.name}>
                {c.name}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
