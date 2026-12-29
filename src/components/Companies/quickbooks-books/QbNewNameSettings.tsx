import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { QbOptions } from '@/api/quickbooksBooks';
import { QbCategorySelect } from './QbCategorySelect';
import { QbFieldsInputs } from './QbFieldsInputs';
import { NAME_TYPES, type QbNameType, type QbNewNameForm } from './qb-new-name';

/**
 * Request #79: the settings of a NEW name made from "Belongs to" — its type, its category and its
 * custom fields. QuickBooks makes it with them, and the transactions that move get them.
 */
export function QbNewNameSettings({
  companyId,
  options,
  value,
  onChange,
  disabled,
}: {
  companyId: number;
  options: QbOptions;
  value: QbNewNameForm;
  onChange: (next: QbNewNameForm) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-4 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">New name settings</legend>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="qb-new-type">Type</Label>
          <Select
            items={NAME_TYPES}
            value={value.type}
            onValueChange={(v) => v && onChange({ ...value, type: v as QbNameType })}
          >
            <SelectTrigger id="qb-new-type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(NAME_TYPES) as QbNameType[]).map((t) => (
                <SelectItem key={t} value={t}>
                  {NAME_TYPES[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="qb-new-category">Category</Label>
          <QbCategorySelect
            companyId={companyId}
            id="qb-new-category"
            categories={options.categories}
            value={value.category}
            onChange={(category) => onChange({ ...value, category })}
          />
          {value.category && (
            <button
              type="button"
              className="self-start text-xs text-muted-foreground underline-offset-2 hover:underline"
              onClick={() => onChange({ ...value, category: null })}
            >
              Keep each transaction&rsquo;s own category
            </button>
          )}
        </div>
      </div>
      <QbFieldsInputs
        idPrefix="qb-new-fields"
        options={options}
        value={value.fields}
        onChange={(fields) => onChange({ ...value, fields })}
      />
      <p className="text-xs text-muted-foreground">
        {value.category
          ? `Every transaction that moves gets ${value.category} and these custom fields.`
          : 'No category picked: each transaction keeps its own, and gets these custom fields.'}
      </p>
    </fieldset>
  );
}
