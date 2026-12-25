import { cn } from '@/lib/utils';
import { QB_TYPE } from './qb-merge';

const TAG = 'rounded px-1.5 py-px text-xs font-medium whitespace-nowrap ring-1 ring-inset';

/** Customer / Supplier / Employee, and "Inactive" when QuickBooks says so. */
export function QbNameTags({ type, active }: { type: string | null; active: boolean }) {
  const t = QB_TYPE[type ?? ''];
  return (
    <>
      {t && <span className={cn(TAG, t.style)}>{t.label}</span>}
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
