import { formatE164 } from '@/lib/phone';
import { KIND_STYLES } from '@/components/Companies/communications/types';

interface CallBackButtonProps {
  number: string;
  onCall?: (number: string) => void;
  /** Set while the line is on a call: disabled, and the wrapper's title says why. */
  blockedReason: string | null;
}

/**
 * "Call this number", on every call, text and WhatsApp row.
 *
 * `stopPropagation` so it dials instead of opening the row — a click that silently
 * placed a phone call when the user meant to read the message would be the worst
 * possible misfire on this screen.
 *
 * ── WHY IT IS NEUTRAL AND NOT GREEN ───────────────────────────────────────────
 * It used to wear `KIND_STYLES.call`'s green, which put two near-identical greens on one
 * line of a WHATSAPP row — emerald channel badge beside a green action pill — and read as
 * the row being mislabelled "Call". Picking some third hue only moves the collision: all
 * five channel colours are spoken for (teal/blue email, purple chat, green call, amber
 * text, emerald WhatsApp). Neutral cannot collide with any of them, and it is also the
 * truer signal — this is an ACTION available on a row, not the row's channel. It fixes the
 * same latent clash on a call row, where green-on-green meant two different things.
 */
export function CallBackButton({
  number,
  onCall,
  blockedReason,
}: CallBackButtonProps) {
  if (!onCall) return null;
  return (
    // The wrapper carries the tooltip (a disabled button shows none) and swallows the
    // click, so pressing a disabled Call never falls through to opening the row.
    <span
      className="shrink-0 inline-flex"
      title={blockedReason ?? `Call ${formatE164(number)}`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        disabled={!!blockedReason}
        onClick={(e) => {
          e.stopPropagation();
          onCall(number);
        }}
        className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-muted/60 disabled:hover:text-muted-foreground"
      >
        <KIND_STYLES.call.Icon size={10} />
        Call
      </button>
    </span>
  );
}
