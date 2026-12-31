import type { QbNameFieldsEdit, QbOptions, QbRule } from '@/api/quickbooksBooks';
import type { CellOption } from './QbCellSelect';

/** What a click on one column of the Rules tab lets staff pick, and the edit it makes. Pure. */
export interface PickList {
  label: string;
  options: CellOption[];
  none: boolean;
  free: boolean;
  edit: (value: string | null) => QbNameFieldsEdit;
}

const listOf = (list: ReadonlyArray<{ id: string; name: string }>): CellOption[] =>
  list.map((o) => ({ value: o.id, label: o.name }));

/** Request #88; null = the column is not something a name has (the customer), or has no list. */
export function pickListOf(
  column: string,
  options: QbOptions,
  row: Pick<QbRule, 'leftover' | 'category'>,
): PickList | null {
  // A split business's old name takes custom fields only with a category of its own.
  if (row.leftover && !row.category) return null;
  const base = { none: true, free: false };
  if (column === 'class' && options.classes.length)
    return { ...base, label: 'Class', options: listOf(options.classes), edit: (v) => ({ classId: v }) };
  if (column === 'location' && options.locations.length)
    return { ...base, label: 'Location', options: listOf(options.locations), edit: (v) => ({ locationId: v }) };
  if (column === 'taxCode' && options.taxCodes.length)
    // A tax code is changed, never taken off.
    return { ...base, none: false, label: 'Sales tax code', options: listOf(options.taxCodes), edit: (v) => (v ? { taxCodeId: v } : {}) };
  const def = column.startsWith('cf:')
    ? options.customFields.find((d) => d.name === column.slice(3))
    : undefined;
  return def
    ? {
        ...base,
        free: true,
        label: def.name,
        options: def.values.map((v) => ({ value: v, label: v })),
        edit: (value) => ({ customFields: [{ id: def.id, name: def.name, value }] }),
      }
    : null;
}
