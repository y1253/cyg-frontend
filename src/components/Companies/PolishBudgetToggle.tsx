import { Checkbox } from '@/components/ui/checkbox';
import { useAiConfig } from '@/hooks/ai/useAiConfig';
import type { DraftPolish } from '@/hooks/ai/useDraftPolish';
import type { PolishBudget } from './polish-utils';

/**
 * The "keep it short" toggle that rides beside the polish button.
 *
 * A CHOICE rather than something applied automatically: a text is billed per
 * 160-character segment, so shortening is usually what you want — but somebody who
 * deliberately wants a longer message should be able to have one. Default-on where
 * length costs money, one click to turn off.
 *
 * Hidden with the rest of the AI controls when assistance is off, and while a preview is
 * up — at that point the decision has already been made and `Re-polish` re-uses it.
 */
export function PolishBudgetToggle({
  polish,
  budget,
  onChange,
  disabled,
}: {
  polish: DraftPolish;
  budget: PolishBudget;
  onChange: (enabled: boolean) => void;
  disabled?: boolean;
}) {
  const { assist } = useAiConfig();
  if (!assist || polish.preview !== null) return null;
  return (
    <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
      <Checkbox
        checked={budget.enabled}
        disabled={disabled || polish.isPending}
        onCheckedChange={(checked) => onChange(checked === true)}
      />
      Keep to {budget.label}
    </label>
  );
}
