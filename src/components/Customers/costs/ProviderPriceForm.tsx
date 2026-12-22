import { useState } from 'react';
import {
  PRICE_FIELD_LABEL,
  PROVIDER_PRICE_FIELDS,
  type CommProvider,
  type ProviderPriceField,
} from '@/api/commCosts';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useUpdateCommProvider } from '@/hooks/costs/useUpdateCommProvider';
import { PriceDialogFooter } from './PriceDialogFooter';
import { PriceField } from './PriceField';
import { text } from './price-text';

interface ProviderPriceFormProps {
  provider: CommProvider;
  onClose: () => void;
}

export function ProviderPriceForm({ provider, onClose }: ProviderPriceFormProps) {
  const save = useUpdateCommProvider();
  const [values, setValues] = useState<Record<ProviderPriceField, string>>(
    () => Object.fromEntries(PROVIDER_PRICE_FIELDS.map(k => [k, text(provider[k])])) as Record<ProviderPriceField, string>,
  );
  const [pricingUrl, setPricingUrl] = useState(provider.pricingUrl ?? '');
  const [voicePricingUrl, setVoicePricingUrl] = useState(provider.voicePricingUrl ?? '');
  const parsed = Object.fromEntries(
    PROVIDER_PRICE_FIELDS.map(k => {
      const raw = values[k].trim();
      return [k, raw === '' ? null : Number(raw)];
    }),
  ) as Record<ProviderPriceField, number | null>;
  const invalid = PROVIDER_PRICE_FIELDS.some(k => {
    const v = parsed[k];
    return v !== null && (!Number.isFinite(v) || v < 0 || v > 10);
  });
  const badUrl = [pricingUrl, voicePricingUrl].some(u => u.trim() !== '' && !/^https:\/\/\S+$/.test(u.trim()));

  return (
    <>
      <DialogHeader>
        <DialogTitle>Prices of {provider.label}</DialogTitle>
        <DialogDescription>
          US dollars, for US / Canadian numbers. Prices set here are kept — the weekly check stops updating them until
          you switch back to automatic. Texts and calls recorded while a price was missing are priced now.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-3 sm:grid-cols-3">
        {PROVIDER_PRICE_FIELDS.map(k => (
          <PriceField
            key={k}
            id={`comm-price-${k}`}
            label={PRICE_FIELD_LABEL[k].label}
            value={values[k]}
            onChange={value => setValues(v => ({ ...v, [k]: value }))}
            hint={`$ ${PRICE_FIELD_LABEL[k].unit}`}
          />
        ))}
      </div>
      <div className="grid gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="comm-pricing-url">Pricing page</Label>
          <Input id="comm-pricing-url" value={pricingUrl} onChange={e => setPricingUrl(e.target.value)} placeholder="https://…" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="comm-voice-pricing-url">Voice pricing page</Label>
          <Input
            id="comm-voice-pricing-url"
            value={voicePricingUrl}
            onChange={e => setVoicePricingUrl(e.target.value)}
            placeholder="https://… (optional)"
          />
          <p className="text-muted-foreground text-[11px]">The weekly check reads these pages for the prices.</p>
        </div>
      </div>
      {save.error && <p className="text-destructive text-sm">{save.error.message}</p>}
      <PriceDialogFooter
        manual={provider.priceSource === 'MANUAL'}
        pending={save.isPending}
        saveDisabled={invalid || badUrl}
        saveLabel="Save prices"
        onAutomatic={() => save.mutate({ id: provider.id, input: { automatic: true } }, { onSuccess: onClose })}
        onSave={() =>
          save.mutate(
            {
              id: provider.id,
              input: { ...parsed, pricingUrl: pricingUrl.trim() || null, voicePricingUrl: voicePricingUrl.trim() || null },
            },
            { onSuccess: onClose },
          )
        }
        onClose={onClose}
      />
    </>
  );
}
