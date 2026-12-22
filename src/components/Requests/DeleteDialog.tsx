import { Loader2 } from 'lucide-react';
import type { StaffRequest } from '@/api/staffRequests';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useDeleteStaffRequest } from '@/hooks/feature-requests/useDeleteStaffRequest';

interface DeleteDialogProps {
  request: StaffRequest;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** "Delete this request?" — the whole request when only they asked, else only them from it. */
export function DeleteDialog({
  request: r,
  open,
  onOpenChange,
}: DeleteDialogProps) {
  const remove = useDeleteStaffRequest();
  const others = r.people - 1;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this request?</DialogTitle>
          <DialogDescription>
            {others > 0
              ? `${others} other ${others === 1 ? 'person' : 'people'} also asked for this. You will be removed from it — it stays open for them.`
              : 'Only you asked for this, so the request will be deleted for good.'}
          </DialogDescription>
        </DialogHeader>
        {remove.isError && <p className="text-sm text-destructive">{remove.error.message}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => remove.mutate(r.id, { onSuccess: () => onOpenChange(false) })}
          >
            {remove.isPending && <Loader2 className="size-4 animate-spin" />}
            {others > 0 ? 'Remove me' : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
