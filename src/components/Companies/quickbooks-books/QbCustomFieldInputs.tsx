import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { QbOptions } from '@/api/quickbooksBooks';

/** Request #62: one input per custom field of the books, with the values seen so far. */
export function QbCustomFieldInputs({
  idPrefix,
  defs,
  options,
  values,
  onChange,
  notSaved = [],
  placeholder,
}: {
  idPrefix: string;
  defs: ReadonlyArray<{ id: string; name: string }>;
  options: QbOptions;
  values: Record<string, string>;
  onChange: (id: string, value: string) => void;
  notSaved?: readonly string[];
  placeholder?: string;
}) {
  if (!defs.length) return null;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {defs.map((d) => {
        const seen = options.customFields.find((o) => o.id === d.id)?.values ?? [];
        const listId = `${idPrefix}-values-${d.id}`;
        return (
          <div key={d.id} className="flex flex-col gap-1.5">
            <Label htmlFor={`${idPrefix}-${d.id}`}>{d.name}</Label>
            <Input
              id={`${idPrefix}-${d.id}`}
              list={seen.length ? listId : undefined}
              autoComplete="off"
              maxLength={255}
              placeholder={placeholder}
              value={values[d.id] ?? ''}
              onChange={(e) => onChange(d.id, e.target.value)}
            />
            {seen.length > 0 && (
              <datalist id={listId}>
                {seen.map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>
            )}
            {notSaved.includes(d.name) && (
              <p className="text-xs text-destructive">
                QuickBooks did not keep this field — change it in QuickBooks.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
