import type { QbNameFieldsEdit, QbOption, QbOptions, QbRule } from '@/api/quickbooksBooks';

/**
 * Request #78: a name's custom fields as a form holds them — one value of each (class, location,
 * tax code, every custom field of the books).
 */
export interface QbFieldState {
  classId: string | null;
  locationId: string | null;
  taxCodeId: string | null;
  /** By custom field id; '' = none. */
  custom: Record<string, string>;
}

export const EMPTY_FIELD_STATE: QbFieldState = {
  classId: null,
  locationId: null,
  taxCodeId: null,
  custom: {},
};

const idOf = (options: QbOption[], name: string | null | undefined) =>
  name ? (options.find((o) => o.name === name)?.id ?? null) : null;

/** What a Rules row has: its saved fields, else what most of its transactions carry. */
export function fieldStateOf(row: QbRule, options: QbOptions): QbFieldState {
  const set = row.setFields;
  if (set)
    return {
      classId: set.class?.id ?? idOf(options.classes, set.class?.name),
      locationId: set.location?.id ?? idOf(options.locations, set.location?.name),
      taxCodeId: set.taxCode?.id ?? idOf(options.taxCodes, set.taxCode?.name),
      custom: Object.fromEntries(set.custom.map((c) => [c.id, c.value])),
    };
  const byName = new Map(options.customFields.map((d) => [d.name, d.id]));
  return {
    classId: idOf(options.classes, row.fields.class?.value),
    locationId: idOf(options.locations, row.fields.location?.value),
    taxCodeId: idOf(options.taxCodes, row.fields.taxCode?.value),
    custom: Object.fromEntries(
      Object.entries(row.fields.custom).flatMap(([name, v]) => {
        const id = byName.get(name);
        return id ? [[id, v.value]] : [];
      }),
    ),
  };
}

/** Every field as staff left it — the server keeps exactly these (one value of each). */
export function fieldEdits(state: QbFieldState, options: QbOptions): QbNameFieldsEdit {
  const out: QbNameFieldsEdit = {};
  if (options.classes.length) out.classId = state.classId;
  if (options.locations.length) out.locationId = state.locationId;
  // A tax code is never taken off: some files refuse a line without one.
  if (options.taxCodes.length && state.taxCodeId) out.taxCodeId = state.taxCodeId;
  const custom = options.customFields.map((d) => ({
    id: d.id,
    name: d.name,
    value: (state.custom[d.id] ?? '').trim() || null,
  }));
  if (custom.length) out.customFields = custom;
  return out;
}

/** Whether staff changed anything from `was`. */
export function fieldsChanged(was: QbFieldState, now: QbFieldState): boolean {
  if (was.classId !== now.classId || was.locationId !== now.locationId) return true;
  if (was.taxCodeId !== now.taxCodeId) return true;
  const ids = new Set([...Object.keys(was.custom), ...Object.keys(now.custom)]);
  return [...ids].some((id) => (was.custom[id] ?? '').trim() !== (now.custom[id] ?? '').trim());
}
