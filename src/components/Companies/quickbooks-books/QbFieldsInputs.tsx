import type { QbOptions } from '@/api/quickbooksBooks';
import { QbCustomFieldInputs } from './QbCustomFieldInputs';
import { QbOptionSelect } from './QbOptionSelect';
import type { QbFieldState } from './qb-field-state';

/**
 * Request #78: a name's custom fields — class, location, tax code and every custom field of the
 * books, ONE value of each (the way a name has one category).
 */
export function QbFieldsInputs({
  idPrefix,
  options,
  value,
  keep,
  onChange,
}: {
  idPrefix: string;
  options: QbOptions;
  value: QbFieldState;
  /** Request #88: a "-mix" — what "leave it" says for each. */
  keep?: { classId: string; locationId: string; taxCodeId: string; custom: string };
  onChange: (next: QbFieldState) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <QbOptionSelect
          id={`${idPrefix}-class`}
          label="Class"
          options={options.classes}
          value={value.classId}
          keep={keep?.classId}
          onChange={(classId) => onChange({ ...value, classId })}
        />
        <QbOptionSelect
          id={`${idPrefix}-location`}
          label="Location"
          options={options.locations}
          value={value.locationId}
          keep={keep?.locationId}
          onChange={(locationId) => onChange({ ...value, locationId })}
        />
        <QbOptionSelect
          id={`${idPrefix}-tax`}
          label="Sales tax code"
          options={options.taxCodes}
          value={value.taxCodeId}
          keep={keep?.taxCodeId}
          noNone={!!keep}
          onChange={(taxCodeId) => onChange({ ...value, taxCodeId })}
        />
      </div>
      <QbCustomFieldInputs
        idPrefix={`${idPrefix}-field`}
        defs={options.customFields}
        options={options}
        values={value.custom}
        placeholder={keep?.custom}
        onChange={(id, v) => onChange({ ...value, custom: { ...value.custom, [id]: v } })}
      />
    </div>
  );
}
