import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSearch,
  ComboboxTrigger,
} from '@/components/ui/combobox';
import type { QbOptions } from '@/api/quickbooksBooks';
import { TYPE_LABELS } from '@/components/Companies/account-type-labels';
import { NewCategoryDialog } from '@/components/Companies/NewCategoryDialog';
import { useCreateQbCategory } from '@/hooks/quickbooks-books/useCreateQbCategory';

const ORDER = ['EXPENSE', 'INCOME', 'ASSET', 'LIABILITY', 'EQUITY'];

interface Section {
  value: string;
  items: string[];
}

/**
 * One of the QuickBooks file's own categories, by section — or a new one, made there at once.
 * Request #65: typing filters the list.
 */
export function QbCategorySelect({
  companyId,
  id,
  categories,
  value,
  onChange,
  defaultOpen = false,
  onClosed,
}: {
  companyId: number;
  id?: string;
  categories: QbOptions['categories'];
  value: string | null;
  onChange: (category: string) => void;
  /** Request #88: opened by a click in a row, which goes back to text when it is closed. */
  defaultOpen?: boolean;
  onClosed?: () => void;
}) {
  const create = useCreateQbCategory(companyId);
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState('');
  /** The name the new category starts with; null = not adding one. */
  const [adding, setAdding] = useState<string | null>(null);
  const sections = useMemo<Section[]>(
    () =>
      ORDER.map((type) => ({
        value: type,
        items: categories.filter((c) => c.type === type).map((c) => c.name),
      })).filter((s) => s.items.length),
    [categories],
  );
  return (
    <>
      <Combobox
        items={sections}
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) onClosed?.();
        }}
        inputValue={query}
        onInputValueChange={setQuery}
        value={value}
        onValueChange={(v: string | null) => v && onChange(v)}
        autoHighlight
      >
        <ComboboxTrigger id={id}>
          {value || <span className="text-muted-foreground">Choose a category</span>}
        </ComboboxTrigger>
        <ComboboxContent>
          <ComboboxSearch placeholder="Type to search…" aria-label="Search categories" />
          <ComboboxEmpty>Nothing matches.</ComboboxEmpty>
          <ComboboxList>
            {(section: Section) => (
              <ComboboxGroup key={section.value} items={section.items}>
                <ComboboxLabel>{TYPE_LABELS[section.value] ?? section.value}</ComboboxLabel>
                <ComboboxCollection>
                  {(name: string) => (
                    <ComboboxItem key={name} value={name}>
                      {name}
                    </ComboboxItem>
                  )}
                </ComboboxCollection>
              </ComboboxGroup>
            )}
          </ComboboxList>
          <div className="shrink-0 border-t p-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="w-full justify-start"
              onClick={() => {
                setAdding(query.trim());
                setOpen(false);
              }}
            >
              <Plus className="size-4" /> New category…
            </Button>
          </div>
        </ComboboxContent>
      </Combobox>
      {adding !== null && (
        <NewCategoryDialog
          create={create}
          initialName={adding}
          open
          onOpenChange={(o) => {
            if (o) return;
            setAdding(null);
            onClosed?.();
          }}
          onCreated={onChange}
        />
      )}
    </>
  );
}
