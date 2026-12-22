import type { CallItem } from '@/api/phone';
import { isAlarmingOutcome } from '@/components/Companies/communications/types';
import { duration } from './inbox-row-utils';
import { CallBackButton } from './CallBackButton';

interface CallRowBodyProps {
  call: CallItem;
  onCall?: (number: string) => void;
  callBlockedReason: string | null;
}

export function CallRowBody({
  call,
  onCall,
  callBlockedReason,
}: CallRowBodyProps) {
  const label =
    call.hasVoicemail
      ? 'Voicemail'
      : call.outcome === 'missed'
        ? // Direction-aware: a call WE placed that rang out is "No answer", not a missed
          // call. See `callOutcomeLabel` — no count moves, only the wording.
          call.direction === 'inbound'
          ? 'Missed call'
          : 'No answer'
        : call.outcome === 'failed'
          ? 'Call failed'
          : call.outcome === 'in-progress'
            ? 'In progress'
            : `${call.direction === 'inbound' ? 'Incoming' : 'Outgoing'} · ${duration(call.durationSec)}`;

  // "Recorded" is what a CONVERSATION has. A voicemail already says so in its label, and
  // appending "· Recorded" to it would read as though the message itself were taped.
  const suffix = call.hasVoicemail
    ? ' · Tap to listen'
    : call.hasRecording
      ? ' · Recorded'
      : '';

  return (
    <div className="flex items-center justify-between gap-2">
      <span
        className={[
          'text-xs truncate',
          call.hasVoicemail ||
          isAlarmingOutcome(call.outcome, call.direction)
            ? 'font-medium text-red-600'
            : 'text-muted-foreground',
        ].join(' ')}
      >
        {label}
        {suffix}
        {/* The AI one-liner, on the SAME line rather than a second one: the row is a
            fixed-height scanning surface, and letting a summary reflow it would make the
            list jump as summaries land minutes after their calls. Absent until the worker
            gets to it, and always absent when PHONE_SUMMARIZE_CALLS is off. */}
        {call.summaryLine ? (
          <span className="font-normal text-muted-foreground">
            {' · '}
            {call.summaryLine}
          </span>
        ) : null}
      </span>
      <CallBackButton
        number={call.counterparty}
        onCall={onCall}
        blockedReason={callBlockedReason}
      />
    </div>
  );
}
