import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { staffRequestFileUrl, type StaffRequest, type StaffRequestFile } from '@/api/staffRequests';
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
import { useAddStaffRequestFiles } from '@/hooks/feature-requests/useAddStaffRequestFiles';
import { useDeleteStaffRequestFile } from '@/hooks/feature-requests/useDeleteStaffRequestFile';
import { acceptRequestFiles } from '@/lib/request-files';
import { AddFilesButton } from './AddFilesButton';
import { FileChip } from './FileChip';
import { dropProps, problemText } from './request-files-utils';

interface RequestCardFilesProps {
  request: StaffRequest;
}

/** Their files on a request card — open, remove, add more. */
export function RequestCardFiles({ request: r }: RequestCardFilesProps) {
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
