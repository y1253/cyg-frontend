import type { CallRecording } from '@/api/phone';
import { recordingUrl } from '@/api/phone';
import { formatEmailDate } from '../message-utils';
import { RecordingProcessing } from './RecordingProcessing';

function duration(totalSec: number): string {
  if (totalSec <= 0) return '0s';
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

interface CallRecordingListProps {
  /** Only the recordings that are ready — one SignalWire has not filed yet would 404. */
  recordings: CallRecording[];
  /** More audio is still on its way: shown under the players. */
  processing: boolean;
}

/** A call's playable recordings (company and internal calls). */
export function CallRecordingList({ recordings, processing }: CallRecordingListProps) {
  return (
    <>
    {recordings.map((r) => (
      <div key={r.sid} className="flex flex-col gap-1">
        {/*
          Points at OUR server, not SignalWire. SignalWire serves recording
          media with no authentication at all, so its URL would be a permanent
          public link to a recorded call. Our route proxies the bytes
          with Range support, so scrubbing works.
        */}
        <audio
          controls
          preload="metadata"
          src={recordingUrl(r)}
          className="w-full"
        />
        <span className="text-xs text-muted-foreground">
          {duration(r.durationSec)}
          {r.createdAt && ` · ${formatEmailDate(r.createdAt)}`}
        </span>
      </div>
    ))}
    {processing && <RecordingProcessing />}
    </>
  );
}
