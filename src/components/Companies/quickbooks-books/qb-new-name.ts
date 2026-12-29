import type { QbNewNameSettings, QbOptions } from '@/api/quickbooksBooks';
import { fieldEdits, type QbFieldState } from './qb-field-state';

/** Request #79: the form of a NEW name's settings in "Belongs to". */
export type QbNameType = QbNewNameSettings['type'];

export const NAME_TYPES: Record<QbNameType, string> = {
  Vendor: 'Supplier',
  Customer: 'Customer',
  Employee: 'Employee',
};

export interface QbNewNameForm {
  type: QbNameType;
  /** null = each transaction keeps its own. */
  category: string | null;
  fields: QbFieldState;
}

/** What the server is sent for the form. */
export function newNameSettings(form: QbNewNameForm, options: QbOptions): QbNewNameSettings {
  return {
    type: form.type,
    ...(form.category ? { category: form.category } : {}),
    ...fieldEdits(form.fields, options),
  };
}
