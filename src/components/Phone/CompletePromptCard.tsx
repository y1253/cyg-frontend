import { CheckCheck, PhoneOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSoftphoneActions, type CompletePromptView } from '@/context/SoftphoneContext';

/**
 * "That call is done" — offered for five seconds after the OTHER side hangs up.
 *
 * ── WHY ONLY THAT ENDING ───────────────────────────────────────────────────────
 * The two endings are not symmetric. An agent who hangs up has "End & complete" under
 * their cursor at the moment they decide the call is finished. An agent whose caller
 * hangs up first has the whole card vanish out from under them, and the only route back
 * to that row is to go and find it in the inbox — which is exactly the friction that
 * leaves calls sitting uncompleted.
 *
 * ⚠️ It dismisses ITSELF. The card it replaces disappeared without being asked to, so a
 * replacement that demanded a click to get rid of would be a strictly worse trade. The
 * countdown is shown rather than implied so the five seconds do not feel like a glitch.
 */
export function CompletePromptCard({ prompt }: { prompt: CompletePromptView }) {
  const { completeEndedCall, dismissCompletePrompt } = useSoftphoneActions();
  const [left, setLeft] = useState(() =>
    Math.max(0, Math.ceil((prompt.until - Date.now()) / 1000)),
  );

  // Derived from the deadline on every tick rather than decremented, so a throttled
  // background tab cannot leave the number stuck at 4 over a card that is already gone.
  useEffect(() => {
    const id = setInterval(
      () => setLeft(Math.max(0, Math.ceil((prompt.until - Date.now()) / 1000))),
      250,
    );
    return () => clearInterval(id);
  }, [prompt.until]);

  return (
    <div className="fixed bottom-4 right-4 z-[200] w-[22rem] max-w-[calc(100vw-2rem)] rounded-xl border bg-background shadow-2xl">
      <div className="flex items-start gap-3 p-4">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
          <PhoneOff size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Call ended
          </p>
          <p className="truncate text-sm font-semibold">{prompt.peer}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            They hung up. Clear it off the list?
          </p>
        </div>
        <button
          type="button"
          onClick={dismissCompletePrompt}
          aria-label="Dismiss"
          className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted"
        >
          <X size={15} />
        </button>
      </div>
      <div className="px-4 pb-4">
        <button
          type="button"
          onClick={completeEndedCall}
          className="flex w-full items-center justify-center gap-1.5 rounded-md bg-slate-700 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-600"
        >
          <CheckCheck size={15} />
          Mark complete
          <span className="ml-1 tabular-nums opacity-70">({left})</span>
        </button>
      </div>
    </div>
  );
}
