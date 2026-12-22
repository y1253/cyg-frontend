import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAiConfig } from '@/hooks/ai/useAiConfig';
import type { DraftPolish } from '@/hooks/ai/useDraftPolish';
import { requested, type PolishBudget } from './polish-utils';

interface PolishButtonProps {
  polish: DraftPolish;
  /** The user's own prose, signature/quote already stripped by splitSignature. */
  draftPlain: string;
  context: string;
  budget?: PolishBudget;
  /** Rendered beside the button — the "keep it short" toggle, where there is one. */
  children?: React.ReactNode;
}

/** The trigger button — hidden once a preview is showing (which offers Re-polish). */
export function PolishButton({
  polish,
  draftPlain,
  context,
  budget,
  children,
}: PolishButtonProps) {
  const { assist } = useAiConfig();
  /**
   * ⚠️ Hidden when AI assistance is off, like every other AI control
   * (`DictateButton`, `TranslatePanel`, `AttachmentSummary`, `VoiceTranscript`).
   *
   * Polish predates the flag and was the one that did not check it, so with
   * `AI_ASSIST=0` the microphone vanished from a composer while "Polish with AI" stayed
   * and kept spending. In the text composers the two sit side by side, which is where
   * that stopped being invisible. `POST /ai/polish-reply` now refuses on the same flag,
   * so the two halves agree rather than the UI merely hiding a working route.
   */
  if (!assist) return null;
  if (polish.preview !== null) return null;
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="gap-1"
        disabled={polish.isPending || !draftPlain.trim()}
        onClick={() => polish.run(draftPlain, context, requested(budget))}
      >
        <Sparkles size={14} />
        {polish.isPending ? 'Polishing…' : 'Polish with AI'}
      </Button>
      {children}
    </>
  );
}
