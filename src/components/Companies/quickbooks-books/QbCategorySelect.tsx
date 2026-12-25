import { useMemo, useState } from 'react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { QbOptions } from '@/api/quickbooksBooks';
import { TYPE_LABELS } from '@/components/Companies/account-type-labels';
import { NewCategoryDialog } from '@/components/Companies/NewCategoryDialog';
import { useCreateQbCategory } from '@/hooks/quickbooks-books/useCreateQbCategory';

/** The last line of the list; not a category. */
const NEW = '\u0000new';
const ORDER = ['EXPENSE', 'INCOME', 'ASSET', 'LIABILITY', 'EQUITY'];

/** One of the QuickBooks file's own categories, by section — or a new one, made there at once. */
export function QbCategorySelect({
  companyId,
  id,
  categories,
  value,
  onChange,
}: {
  companyId: number;
  id?: string;
  categories: QbOptions['categories'];
  value: string | null;
  onChange: (category: string) => void;
}) {
  const create = useCreateQbCategory(companyId);
  const [adding, setAdding] = useState(false);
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
    <>
    <Select
      items={labels}
      value={value}
      onValueChange={(v) => (v === NEW ? setAdding(true) : v && onChange(v))}
    >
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
        <SelectSeparator />
        {/* Always in sight, above the list's own scroll arrow. */}
        <SelectItem value={NEW} className="sticky bottom-6 z-10 bg-popover font-medium">
          New category…
        </SelectItem>
      </SelectContent>
    </Select>
    <NewCategoryDialog
      create={create}
      open={adding}
      onOpenChange={setAdding}
      onCreated={onChange}
    />
    </>
  );
}
