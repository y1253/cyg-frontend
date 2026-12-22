import { useEffect, useRef, useState } from 'react';
import { DTMF_KEYS, dtmfTones } from '@/lib/dtmf';
import { playDtmfTone, unlockAudio } from '@/lib/notificationSound';

/**
 * The in-call keypad.
 *
 * ── WHY IT IS INLINE AND NOT A DIALOG ─────────────────────────────────────────
 * `TransferPicker` is a shadcn `Dialog` and gets away with it because a transfer ends the
 * agent's involvement in the call. A dial pad is the opposite: it is used *while listening
 * to an IVR*, so a focus trap and a page-blocking backdrop are exactly wrong — and
 * `DialogContent` portals at `z-50`, i.e. BEHIND this overlay's own `z-[200]`.
 *
 * Owns its own `digits` so the parent can drop them with a `key` when the call sid
 * changes, and so a re-render of the card does not churn them.
 */
export function DialPad({ onDigit }: { onDigit: (digit: string) => boolean }) {
  const [digits, setDigits] = useState('');
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  // Focus on open, which is what makes the keyboard handler below reachable at all.
  useEffect(() => {
    ref.current?.focus();
  }, []);

  function press(key: string) {
    // The context is normally unlocked by NotificationContext's one-shot global listener
    // long before any call, but `resume()` is async — doing it here too costs nothing and
    // covers a genuinely cold tab. Only the local beep depends on it; the digit does not.
    unlockAudio();
    const ok = onDigit(key);
    if (!ok) {
      setFailed(true);
      return;
    }
    // Cleared on success, so a transient refusal does not leave the warning standing over
    // a pad that is now working.
    setFailed(false);
    const tones = dtmfTones(key);
    // Played for the same length the wire tone is held, or the echo stops meaning what it
    // looks like it means.
    if (tones) playDtmfTone(tones[0], tones[1], 160);
    setDigits((prev) => prev + key);
  }

  return (
    <div
      ref={ref}
      // ⚠️ tabIndex + a handler ON THIS CONTAINER, never a `window` listener. The overlay
      // follows the user onto every page for the whole call, so a document-level handler
      // would take digits typed into any field anywhere — and the usual
      // `e.target instanceof HTMLInputElement` guard misses `contentEditable`, which is
      // exactly what the email composer is. Scoping by focus makes that unreachable by
      // construction. Not a focus trap: Tab still leaves.
      tabIndex={-1}
      onKeyDown={(e) => {
        // Holding a key fires ~30 keydowns a second, which would be seconds of
        // machine-gun DTMF into somebody's IVR.
        if (e.repeat) return;
        if (!(DTMF_KEYS as readonly string[]).includes(e.key)) return;
        e.preventDefault();
        press(e.key);
      }}
      // `min-h-0` is load-bearing: a flex child defaults to `min-height:auto`, which
      // defeats `overflow-y-auto` and would let the card grow past the viewport and push
      // Hang up off-screen. `overscroll-contain` stops a scroll here chaining to the page
      // behind an overlay that is deliberately not modal.
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t px-3 pb-3 pt-2 outline-none"
    >
      <div className="mb-2 flex h-6 items-center justify-between gap-2">
        <span className="shrink-0 text-[11px] uppercase tracking-wide text-muted-foreground">
          {failed ? 'Tones unavailable' : 'Sent'}
        </span>
        {failed ? (
          <span className="truncate text-xs text-amber-700">
            This call did not negotiate tone support
          </span>
        ) : (
          // Tail-clipped rather than wrapped: an unbounded string in a flex row would
          // stretch the pad below it. There is deliberately no backspace — a sent digit
          // cannot be recalled, and a delete key would imply otherwise.
          <span className="truncate text-right font-mono text-sm tabular-nums text-muted-foreground">
            {digits.slice(-24)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {DTMF_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => press(key)}
            className="rounded-md bg-muted py-2.5 text-base font-medium tabular-nums hover:bg-muted/70 active:bg-muted/50"
          >
            {key}
          </button>
        ))}
      </div>
    </div>
  );
}
