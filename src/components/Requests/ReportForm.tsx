import { useState, type FormEvent } from 'react';
import { Bug, Lightbulb, Loader2, MonitorPlay, PencilLine } from 'lucide-react';
import type { FeatureType } from '@/api/featureRequests';
import { DictateButton } from '@/components/Companies/DictateButton';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCreateStaffRequest } from '@/hooks/feature-requests/useCreateStaffRequest';
import { acceptRequestFiles } from '@/lib/request-files';
import { cn } from '@/lib/utils';
import { NewRequestFiles } from './NewRequestFiles';
import { useStaffRecording } from './record-context';
import { WayCard } from './WayCard';

type Way = 'describe' | 'record';

interface ReportFormProps {
  initialType: FeatureType;
  onDone: () => void;
}

export function ReportForm({ initialType, onDone }: ReportFormProps) {
  const recording = useStaffRecording();
  const create = useCreateStaffRequest();
  const [type, setType] = useState<FeatureType>(initialType);
  const [way, setWay] = useState<Way | null>(null);
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [dictating, setDictating] = useState(false);
  const bug = type === 'BUG';

  const send = (e: FormEvent) => {
    e.preventDefault();
    // A dictation still being written up would land after the dialog closed — wait for it.
    if (!summary.trim() || dictating) return;
    create.mutate(
      { summary: summary.trim(), request: details.trim() || undefined, type, files },
      { onSuccess: onDone },
    );
  };

  // Straight from the click: the browser only shares a tab inside the user's gesture.
  const record = () => {
    setRecordError(null);
    void recording
      .startRecording({ type, summary: summary.trim() || undefined, details: details.trim() || undefined })
      .then((error) => (error ? setRecordError(error) : onDone()));
  };
  const starting = recording.phase === 'starting';

  return (
    <>
      <DialogHeader>
        <DialogTitle>{bug ? 'Report a bug' : 'Suggest a feature'}</DialogTitle>
        <DialogDescription>
          Write it down, or record your screen and explain it out loud — whatever is easier.
        </DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
        {(['BUG', 'FEATURE'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setType(k)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors',
              type === k && 'bg-white text-foreground shadow-sm',
            )}
          >
            {k === 'BUG' ? <Bug className="size-4" /> : <Lightbulb className="size-4" />}
            {k === 'BUG' ? 'Report a bug' : 'Suggest a feature'}
          </button>
        ))}
      </div>

      {!way ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <WayCard
            icon={<PencilLine className="size-5" />}
            title="Describe it"
            hint="Write what happened or what you would like."
            onClick={() => setWay('describe')}
          />
          <WayCard
            icon={<MonitorPlay className="size-5" />}
            title="Record my screen"
            hint="Show us on this page and talk us through it."
            onClick={() => setWay('record')}
          />
        </div>
      ) : way === 'describe' ? (
        <form onSubmit={send} className="contents">
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="report-summary">{bug ? 'What went wrong?' : 'What would you like?'}</Label>
              <Input
                id="report-summary"
                autoFocus
                maxLength={200}
                placeholder={bug ? 'e.g. Marking a task complete does nothing' : 'e.g. Filter the dashboard by assignee'}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                // 2026-12-18 (request #8): Enter here used to SEND the request (a one-line field in
                // a form) with the details still empty. It moves on to the details instead.
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  document.getElementById('report-details')?.focus();
                }}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="report-details">Details (optional)</Label>
              <Textarea
                id="report-details"
                rows={4}
                maxLength={4000}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                onPaste={(e) => {
                  // A screenshot pasted into the details is attached, not lost.
                  if (!e.clipboardData.files.length) return;
                  e.preventDefault();
                  const picked = acceptRequestFiles(Array.from(e.clipboardData.files), files.length).files;
                  if (picked.length) setFiles([...files, ...picked]);
                }}
              />
              {/* Say it instead of typing it — the words land in the details. */}
              <DictateButton
                disabled={create.isPending}
                onBusyChange={setDictating}
                onText={(text) =>
                  setDetails((c) => (c.trim() ? `${c.trim()} ${text}` : text).slice(0, 4000))
                }
              />
            </div>
            <NewRequestFiles files={files} onChange={setFiles} />
            {create.error && (
              <p role="alert" className="text-sm text-destructive">
                {create.error.message}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setWay(null)}>
              Back
            </Button>
            <Button type="submit" disabled={create.isPending || dictating || !summary.trim()}>
              {(create.isPending || dictating) && <Loader2 className="size-4 animate-spin" />}
              {dictating ? 'Finishing dictation…' : 'Send request'}
            </Button>
          </DialogFooter>
        </form>
      ) : (
        <>
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="record-summary">Title (optional)</Label>
              <Input
                id="record-summary"
                autoFocus
                maxLength={200}
                placeholder="We write one from what you say if you leave it empty"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </div>
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900 ring-1 ring-red-200">
              We record this tab, your mouse and your voice from this computer’s microphone — no AI is on the
              line. Press Stop at the top when you are done; we write up your request and it appears under
              Building together.
            </p>
            {recordError && (
              <p role="alert" className="text-sm text-destructive">
                {recordError}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setWay(null)}>
              Back
            </Button>
            <Button
              type="button"
              onClick={record}
              disabled={starting || recording.phase === 'live'}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {starting ? <Loader2 className="size-4 animate-spin" /> : <span className="size-2.5 rounded-full bg-white" />}
              Share this tab and record
            </Button>
          </DialogFooter>
        </>
      )}
    </>
  );
}
