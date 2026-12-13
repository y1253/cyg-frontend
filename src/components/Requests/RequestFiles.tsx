import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import { FileText, ImageIcon, Loader2, Paperclip, X } from 'lucide-react';
import { staffRequestFileUrl, type StaffRequest, type StaffRequestFile } from '@/api/staffRequests';
import { formatBytes } from '@/components/Companies/message-utils';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';
import { useAddStaffRequestFiles, useDeleteStaffRequestFile } from '@/hooks/useStaffRequests';
import { acceptRequestFiles, REQUEST_FILE_ACCEPT, type RequestFileProblem } from '@/lib/request-files';

/** The sentence for what was refused. */
function problemText(p: RequestFileProblem | null): string | null {
  if (!p) return null;
  if (p.kind === 'tooMany') return `A request can have up to ${p.max} files.`;
  if (p.kind === 'tooBig') return `“${p.name}” is larger than 25 MB.`;
  return `“${p.name}” can't be added. Attach a picture, a PDF, a Word, Excel, PowerPoint, CSV or text file, or a ZIP.`;
}

/** A hidden file input with an "Add files" button. */
function AddFilesButton({ onPick, busy }: { onPick: (files: File[]) => void; busy?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        accept={REQUEST_FILE_ACCEPT}
        className="hidden"
        onChange={(e) => {
          onPick(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="h-7 gap-1.5"
      >
        {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Paperclip className="size-3.5" />}
        {busy ? 'Adding…' : 'Add files'}
      </Button>
    </>
  );
}

function FileChip({
  name,
  mime,
  size,
  href,
  onRemove,
}: {
  name: string;
  mime: string;
  size: number;
  href?: string;
  onRemove?: () => void;
}) {
  const Icon = mime.startsWith('image/') ? ImageIcon : FileText;
  const label: ReactNode = (
    <>
      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{name}</span>
      <span className="shrink-0 text-muted-foreground">{formatBytes(size)}</span>
    </>
  );
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-md border bg-slate-50 py-0.5 pr-1 pl-2 text-xs">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          title={`Open ${name}`}
          className="inline-flex min-w-0 items-center gap-1 hover:underline"
        >
          {label}
        </a>
      ) : (
        <span className="inline-flex min-w-0 items-center gap-1">{label}</span>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name}`}
          title={`Remove ${name}`}
          className="rounded p-0.5 text-muted-foreground hover:bg-slate-200 hover:text-destructive"
        >
          <X className="size-3" />
        </button>
      )}
    </span>
  );
}

/** Files dropped onto an element, ready for `acceptRequestFiles`. */
function dropProps(onFiles: (files: File[]) => void) {
  return {
    onDragOver: (e: DragEvent) => {
      if (e.dataTransfer.types.includes('Files')) e.preventDefault();
    },
    onDrop: (e: DragEvent) => {
      if (!e.dataTransfer.files.length) return;
      e.preventDefault();
      onFiles(Array.from(e.dataTransfer.files));
    },
  };
}

/** The files picked in "Describe it", sent with the request (picker, drop, or a paste in the form). */
export function NewRequestFiles({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const add = (picked: File[]) => {
    const r = acceptRequestFiles(picked, files.length);
    setProblem(problemText(r.problem));
    if (r.files.length) onChange([...files, ...r.files]);
  };
  return (
    <div {...dropProps(add)} className="grid gap-1.5 rounded-lg border border-dashed px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <AddFilesButton onPick={add} />
        <span className="text-xs text-muted-foreground">
          Pictures, PDF, Word, Excel and other documents — up to 10 files, 25 MB each.
        </span>
      </div>
      {files.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {files.map((f, i) => (
            <FileChip
              key={`${f.name}-${i}`}
              name={f.name}
              mime={f.type}
              size={f.size}
              onRemove={() => {
                setProblem(null);
                onChange(files.filter((_, j) => j !== i));
              }}
            />
          ))}
        </div>
      )}
      {problem && <p className="text-xs text-destructive">{problem}</p>}
    </div>
  );
}

/** Their files on a request card — open, remove, add more. */
export function RequestCardFiles({ request: r }: { request: StaffRequest }) {
  const { token } = useAuth();
  const addFiles = useAddStaffRequestFiles();
  const removeFile = useDeleteStaffRequestFile();
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<StaffRequestFile | null>(null);

  const add = (picked: File[]) => {
    const res = acceptRequestFiles(picked, r.attachments.length);
    setError(problemText(res.problem));
    if (!res.files.length) return;
    addFiles.mutate(
      { requestId: r.id, files: res.files },
      { onError: (e) => setError(e instanceof Error ? e.message : String(e)) },
    );
  };

  return (
    <div {...dropProps(add)} className="mt-3 flex flex-wrap items-center gap-1.5">
      {r.attachments.map((f) => (
        <FileChip
          key={f.id}
          name={f.filename}
          mime={f.mimeType}
          size={f.sizeBytes}
          href={token ? staffRequestFileUrl(token, f.id) : undefined}
          onRemove={() => setRemoving(f)}
        />
      ))}
      <AddFilesButton onPick={add} busy={addFiles.isPending} />
      {error && <p className="w-full text-xs text-destructive">{error}</p>}

      <Dialog open={removing !== null} onOpenChange={(o) => !o && setRemoving(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove</DialogTitle>
            <DialogDescription>{removing && `Remove “${removing.filename}” from this request?`}</DialogDescription>
          </DialogHeader>
          {removeFile.isError && <p className="text-sm text-destructive">{removeFile.error.message}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={removeFile.isPending}
              onClick={() => removing && removeFile.mutate(removing.id, { onSuccess: () => setRemoving(null) })}
            >
              {removeFile.isPending && <Loader2 className="size-4 animate-spin" />}
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
