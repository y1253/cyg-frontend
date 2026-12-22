import { Check, Loader2, PhoneForwarded, Building2, Undo2 } from 'lucide-react';
import { type ReactNode } from 'react';
import { formatE164 } from '@/lib/phone';
import { type IncomingCallInfo, type TransferView } from '@/context/SoftphoneContext';
import { otherPartyName } from '@/components/Phone/call-slots';

/**
 * What the TRANSFERRING agent sees while their colleague's phone rings.
 *
 * Before this existed the overlay simply carried on reading "On call · mm:ss" until the
 * BYE landed — and then, because the transfer `<Dial><Sip>` forks an INVITE back to
 * every browser sharing the SIP credential, the agent was rung by the call they had just
 * handed over. This card is the visible half of that fix; the `'transferring'` phase
 * behind it is what actually suppresses the ring.
 *
 * Deliberately NOT the same card with a different label: none of Hold / Mute / Transfer /
 * Hang up mean anything here — there is no longer a bridge to act on — and leaving them
 * on screen would invite an agent to press them.
 */
export function TransferringCard({
  info,
  transfer,
  canTakeBack,
  onTakeBack,
  onOpenCompany,
  extra,
}: {
  info: IncomingCallInfo | null;
  transfer: TransferView | null;
  canTakeBack: boolean;
  onTakeBack: () => void;
  onOpenCompany: (companyId: number) => void;
  /**
   * The waiting-call banner and the call switcher, when there are other calls in hand.
   *
   * Null in the ordinary single-call transfer, which is what keeps this card exactly what
   * it has always been. This branch returns early from the main shell, so without this
   * the strip would not exist for the whole length of a transfer — leaving the agent with
   * no way back to a caller they have parked.
   */
  extra?: ReactNode;
}) {
  const name = transfer?.target.name ?? 'your colleague';
  const state = transfer?.state ?? 'ringing';
  const done = state === 'answered';
  const otherParty = info?.direction === 'outbound' ? info?.to : info?.from;

  const headline =
    state === 'answered'
      ? 'Transfer complete'
      : state === 'no-answer'
        ? 'Nobody picked up'
        : state === 'ended'
          ? 'Transfer finished'
          : 'Transferring…';

  const detail =
    state === 'answered'
      ? `${name} picked up`
      : state === 'no-answer'
        ? `${name} did not answer — the caller was sent to voicemail`
        : state === 'ended'
          ? 'The call has ended'
          : `Ringing ${name}…`;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[200] flex justify-center px-4">
      <div
        className={[
          'pointer-events-auto w-full max-w-sm rounded-xl border bg-background shadow-2xl',
          done ? 'border-green-400' : 'border-amber-300',
        ].join(' ')}
      >
        <div className="flex items-start gap-3 p-4">
          <div
            className={[
              'flex size-10 shrink-0 items-center justify-center rounded-full',
              done
                ? 'bg-green-100 text-green-700'
                : 'bg-amber-100 text-amber-700',
            ].join(' ')}
          >
            {done ? <Check size={18} /> : <PhoneForwarded size={18} />}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {headline}
            </p>
            <p className="truncate text-sm font-semibold">
              {otherPartyName(info) ||
                formatE164(otherParty) ||
                info?.from ||
                'Unknown caller'}
            </p>
            {info && (
              <button
                type="button"
                onClick={() => onOpenCompany(info.companyId)}
                className="mt-0.5 flex items-center gap-1 text-xs text-teal-700 hover:underline"
              >
                <Building2 size={12} />
                <span className="truncate">{info.companyName}</span>
              </button>
            )}
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              {state === 'ringing' && (
                <Loader2 size={12} className="shrink-0 animate-spin" />
              )}
              <span className="truncate">{detail}</span>
            </p>
          </div>
        </div>

        {/*
          Only offered while the fork this browser is holding is still live. Once the
          colleague answers, SignalWire cancels our branch and there is nothing left to
          accept — so the button disappears rather than failing when pressed.
        */}
        {canTakeBack && (
          <div className="flex gap-2 border-t p-3">
            <button
              onClick={onTakeBack}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-muted px-3 py-2 text-sm font-medium hover:bg-muted/70"
            >
              <Undo2 size={14} />
              Take it back
            </button>
          </div>
        )}
        {extra}
      </div>
    </div>
  );
}
