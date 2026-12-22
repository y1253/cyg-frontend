import { Building2, Phone, PhoneIncoming, PhoneOff } from 'lucide-react';
import type { CallRow } from '@/components/Phone/call-slots';

/**
 * A call ringing while the agent is already talking to somebody.
 *
 * Teal with a pulsing ring, matching `RingingCallBanner` in the Communications tab — the
 * same event, so it should look like the same thing wherever the agent happens to be.
 */
export function WaitingCallBanner({
  row,
  currentCompany,
  onAnswer,
  onEndAndAnswer,
  onDecline,
}: {
  row: CallRow;
  /** Named in the button hints, so neither destructive choice is a guess. */
  currentCompany: string | null;
  onAnswer: () => void;
  onEndAndAnswer: () => void;
  onDecline: () => void;
}) {
  return (
    <div className="shrink-0 border-t border-teal-200 bg-teal-50/70 p-3">
      <div className="flex items-start gap-2.5">
        <span className="relative mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white">
          <Phone size={13} />
          {/* A quiet pulse: the agent is mid-conversation, so this says "now" without
              becoming a second thing shouting at them. */}
          <span className="absolute inset-0 animate-ping rounded-full bg-teal-400/40" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-wide text-teal-800">
            Call waiting
          </p>
          <p className="flex items-center gap-1 truncate text-xs font-semibold text-teal-900">
            <Building2 size={11} className="shrink-0" />
            <span className="truncate">{row.company}</span>
          </p>
          <p className="truncate text-xs text-teal-800">{row.party}</p>
        </div>
      </div>
      {/* A grid, for the reason SECONDARY_BTN gives: a long label must not be able to
          re-wrap three choices into an order the agent did not expect. */}
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={onAnswer}
          title={
            currentCompany
              ? `Puts ${currentCompany} on hold`
              : 'Answer this call'
          }
          className="flex items-center justify-center gap-1 rounded-md bg-green-600 px-2 py-1.5 text-[11px] font-medium text-white hover:bg-green-500"
        >
          <Phone size={12} />
          Answer
        </button>
        <button
          type="button"
          onClick={onEndAndAnswer}
          title={
            currentCompany
              ? `Hangs up on ${currentCompany}`
              : 'Ends the current call first'
          }
          className="flex items-center justify-center gap-1 rounded-md bg-red-600 px-2 py-1.5 text-[11px] font-medium text-white hover:bg-red-500"
        >
          <PhoneIncoming size={12} />
          End &amp; answer
        </button>
        <button
          type="button"
          onClick={onDecline}
          title="Sends the caller to voicemail"
          className="flex items-center justify-center gap-1 rounded-md border bg-background px-2 py-1.5 text-[11px] font-medium hover:bg-muted"
        >
          <PhoneOff size={12} />
          Decline
        </button>
      </div>
    </div>
  );
}
