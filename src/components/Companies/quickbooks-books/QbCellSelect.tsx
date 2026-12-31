import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  ComboboxTrigger,
} from '@/components/ui/combobox';

export interface CellOption {
  value: string;
  label: string;
}

/** Request #88: a list opened by a click in a row, with a search box. Closing it = no change. */
export function QbCellSelect({
  label,
  options,
  none,
  free = false,
  onPick,
  onClosed,
}: {
  label: string;
  options: CellOption[];
  /** "None" can be picked. */
  none: boolean;
  /** Any text can be typed (a custom field), not only what is listed. */
  free?: boolean;
  onPick: (value: string | null) => void;
  onClosed: () => void;
}) {
  const [query, setQuery] = useState('');
  const items: CellOption[] = [...(none ? [{ value: '', label: 'None' }] : []), ...options];
  const typed = query.trim();
  const isNew = free && !!typed && !options.some((o) => o.label.toLowerCase() === typed.toLowerCase());
  return (
    <Combobox
      items={items}
      defaultOpen
      onOpenChange={(o) => !o && onClosed()}
      inputValue={query}
      onInputValueChange={setQuery}
      value={null as CellOption | null}
      onValueChange={(o: CellOption | null) => o && onPick(o.value || null)}
      autoHighlight
    >
      <ComboboxTrigger aria-label={label}>
        <span className="text-muted-foreground">{label}</span>
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxSearch
          placeholder={free ? 'Search or type a value…' : 'Type to search…'}
          aria-label={`Search ${label}`}
          maxLength={255}
        />
        <ComboboxEmpty>{isNew ? '' : 'Nothing matches.'}</ComboboxEmpty>
        <ComboboxList>
          {(o: CellOption) => (
            <ComboboxItem key={o.value} value={o}>
              {o.label}
            </ComboboxItem>
          )}
        </ComboboxList>
        {isNew && (
          <div className="shrink-0 border-t p-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="w-full justify-start truncate"
              onClick={() => {
                onPick(typed);
                onClosed();
              }}
            >
              Use &ldquo;{typed}&rdquo;
            </Button>
          </div>
        )}
      </ComboboxContent>
    </Combobox>
  );
}
