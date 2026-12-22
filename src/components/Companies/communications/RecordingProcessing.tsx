import { Loader2 } from 'lucide-react';

/** SignalWire files a long call's audio minutes after it ends — say so, never "none". */
export function RecordingProcessing() {
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      Recording is still processing — loading…
    </p>
  );
}
