import { useState } from 'react';
import type { AiModelPrice, AiModelPriceInput } from '@/api/aiCosts';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUpdateAiModelPrice } from '@/hooks/costs/useUpdateAiModelPrice';
import { PriceDialogFooter } from './PriceDialogFooter';
import { PriceField } from './PriceField';
import { text } from './price-text';

type Field = keyof Omit<AiModelPriceInput, 'automatic'>;

const FIELDS: { key: Field; label: string; hint: string }[] = [
  { key: 'inputPerMTok', label: 'Input', hint: '$ per 1M tokens' },
  { key: 'cachedInputPerMTok', label: 'Cached input', hint: '$ per 1M tokens (blank = input price)' },
  { key: 'outputPerMTok', label: 'Output', hint: '$ per 1M tokens' },
  { key: 'audioInputPerMTok', label: 'Audio input', hint: '$ per 1M tokens (blank = input price)' },
  { key: 'audioOutputPerMTok', label: 'Audio output', hint: '$ per 1M tokens (blank = output price)' },
  { key: 'perMinute', label: 'Per audio minute', hint: '$ per minute (transcription)' },
];

interface ModelPriceFormProps {
  model: AiModelPrice;
  onClose: () => void;
}

export function ModelPriceForm({ model, onClose }: ModelPriceFormProps) {
  const save = useUpdateAiModelPrice();
  const [values, setValues] = useState<Record<Field, string>>(() => ({
    inputPerMTok: text(model.inputPerMTok),
    cachedInputPerMTok: text(model.cachedInputPerMTok),
    outputPerMTok: text(model.outputPerMTok),
    audioInputPerMTok: text(model.audioInputPerMTok),
    audioOutputPerMTok: text(model.audioOutputPerMTok),
    perMinute: text(model.perMinute),
  }));
  const parsed = Object.fromEntries(
    FIELDS.map(f => {
      const raw = values[f.key].trim();
      return [f.key, raw === '' ? null : Number(raw)];
    }),
  ) as Record<Field, number | null>;
  const invalid = FIELDS.some(f => {
    const v = parsed[f.key];
    return v !== null && (!Number.isFinite(v) || v < 0);
  });
  const empty = parsed.inputPerMTok === null && parsed.outputPerMTok === null && parsed.perMinute === null;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Price of {model.name}</DialogTitle>
        <DialogDescription>
          What OpenAI charges for this model. A price set here is kept — the weekly check stops updating it until
          you switch back to automatic. Calls made while it had no price are priced now.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(f => (
          <PriceField
            key={f.key}
            id={`price-${f.key}`}
            label={f.label}
            value={values[f.key]}
            onChange={value => setValues(v => ({ ...v, [f.key]: value }))}
            hint={f.hint}
          />
        ))}
      </div>
      {save.error && <p className="text-destructive text-sm">{save.error.message}</p>}
      <PriceDialogFooter
        manual={model.priceSource === 'MANUAL'}
        pending={save.isPending}
        saveDisabled={invalid || empty}
        saveLabel="Save price"
        onAutomatic={() => save.mutate({ id: model.id, input: { automatic: true } }, { onSuccess: onClose })}
        onSave={() => save.mutate({ id: model.id, input: parsed }, { onSuccess: onClose })}
        onClose={onClose}
      />
    </>
  );
}
