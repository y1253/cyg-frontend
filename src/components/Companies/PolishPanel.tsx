import { Check, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAiConfig } from '@/hooks/ai/useAiConfig';
import type { DraftPolish } from '@/hooks/ai/useDraftPolish';
import { requested, type PolishBudget } from './polish-utils';

interface PolishPanelProps {
  polish: DraftPolish;
  /** Conversation context handed to the model so it keeps the thread's tone. */
  context: string;
  /** Called with the accepted polished TEXT; the caller converts it to HTML. */
  onAccept: (polished: string) => void;
  /** Only for the length-billed channels; omitted for email and chat. */
  budget?: PolishBudget;
}

/**
 * "Polish with AI" button plus the preview card (Accept / Re-polish / Discard).
 * Visual parity with the Communications tab's inline version, extracted so
 * compose, reply and forward all share one implementation.
 */
export function PolishPanel({
  polish,
  context,
  onAccept,
  budget,
}: PolishPanelProps) {
  const { assist } = useAiConfig();
  // Same guard as the button below — see its comment. Without it here too, a preview
  // already on screen would survive the flag being switched off.
  if (!assist) return null;

  // ⚠️ Measured against the budget whether or not the toggle is on: the toggle decides
  // what we ASK for, this decides what we got. A hard limit is exceeded just as badly by
  // a reply nobody asked to be short.
  const over =
    budget && polish.preview !== null && polish.preview.length > budget.maxChars
      ? polish.preview.length
      : null;

  return (
    <>
      {polish.preview !== null && (
        <div className="rounded-md border border-teal-200 bg-teal-50/60 p-3 flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-teal-700">
            <Sparkles size={13} /> AI-polished version
            {budget && (
              <span
                className={
                  over ? 'ml-auto text-destructive' : 'ml-auto text-teal-700/70'
                }
              >
                {polish.preview.length} / {budget.maxChars}
              </span>
            )}
          </div>
          <p className="text-sm whitespace-pre-wrap text-foreground">
            {polish.preview}
          </p>
          {over !== null && budget && (
            <p className="text-xs text-destructive">
              {budget.hard
                ? `Too long to send — ${over} characters, and ${budget.label} allows ${budget.maxChars}. Re-polish, or edit it down yourself.`
                : `Longer than ${budget.label} (${over} characters), so it will be billed as more than one. Accept anyway, or re-polish.`}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              // Blocked ONLY for a hard provider limit. Over-length on SMS is the user's
              // call to make — it costs more, it does not fail.
              disabled={over !== null && budget?.hard}
              onClick={() => {
                if (polish.preview !== null) onAccept(polish.preview);
                polish.reset();
              }}
              className="bg-teal-600 hover:bg-teal-700 text-white gap-1"
            >
              <Check size={13} /> Accept
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={polish.isPending}
              onClick={() => polish.rePolish(context, requested(budget))}
            >
              {polish.isPending ? 'Polishing…' : 'Re-polish'}
            </Button>
            <Button size="sm" variant="outline" onClick={polish.reset}>
              Discard
            </Button>
          </div>
        </div>
      )}
      {polish.isError && (
        <p className="text-xs text-destructive">
          {polish.error?.message ?? 'Failed to polish message'}
        </p>
      )}
    </>
  );
}
