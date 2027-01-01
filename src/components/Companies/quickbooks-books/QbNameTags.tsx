import { cn } from '@/lib/utils';
import { QB_TYPE } from './qb-merge';

const TAG = 'rounded px-1.5 py-px text-xs font-medium whitespace-nowrap ring-1 ring-inset';

/** Customer / Supplier / Employee, its currency, and "Inactive" when QuickBooks says so. */
export function QbNameTags({
  type,
  active,
  currency,
}: {
  type: string | null;
  active: boolean;
  /** Shown when given: only where a company has more than one. */
  currency?: string | null;
}) {
  const t = QB_TYPE[type ?? ''];
  return (
    <>
      {t && <span className={cn(TAG, t.style)}>{t.label}</span>}
      {currency && (
        <span
          className={cn(TAG, 'bg-muted text-foreground ring-border')}
          title="Its currency in QuickBooks"
        >
          {currency}
        </span>
      )}
      {!active && (
        <span
          className={cn(TAG, 'bg-muted text-muted-foreground ring-border')}
          title="Inactive in QuickBooks"
        >
          Inactive
        </span>
      )}
    </>
  );
}
