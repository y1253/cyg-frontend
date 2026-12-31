import type { QbNameFieldsEdit, QbOption, QbOptions, QbRule } from '@/api/quickbooksBooks';

/**
 * Request #78: a name's custom fields as a form holds them — one value of each (class, location,
 * tax code, every custom field of the books).
 */
export interface QbFieldState {
  /** undefined = keep what each line has (a "-mix" only, request #88). */
  classId: string | null | undefined;
  locationId: string | null | undefined;
  taxCodeId: string | null | undefined;
  /** By custom field id; '' = none (on a "-mix": keep). */
  custom: Record<string, string>;
}

export const EMPTY_FIELD_STATE: QbFieldState = {
  classId: null,
  locationId: null,
  taxCodeId: null,
  custom: {},
};

/** A "-mix" starts with nothing picked: only what staff pick goes on every line. */
export const KEEP_FIELD_STATE: QbFieldState = {
  classId: undefined,
  locationId: undefined,
  taxCodeId: undefined,
  custom: {},
};

/** Only what staff picked for a "-mix". */
export function mixEdits(state: QbFieldState, options: QbOptions): QbNameFieldsEdit {
  const custom = options.customFields.flatMap((d) => {
    const value = (state.custom[d.id] ?? '').trim();
    return value ? [{ id: d.id, name: d.name, value }] : [];
  });
  return {
    ...(state.classId !== undefined ? { classId: state.classId } : {}),
    ...(state.locationId !== undefined ? { locationId: state.locationId } : {}),
    // A tax code is never taken off.
    ...(state.taxCodeId ? { taxCodeId: state.taxCodeId } : {}),
    ...(custom.length ? { customFields: custom } : {}),
  };
}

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
  if (options.classes.length) out.classId = state.classId ?? null;
  if (options.locations.length) out.locationId = state.locationId ?? null;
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
