import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useDeleteAgent } from '@/hooks/agents/useDeleteAgent';
import type { Agent } from '@/api/agents';

export function DeleteAgentDialog({
  companyId,
  agent,
  onClose,
}: {
  companyId: number;
  agent: Agent | null;
  onClose: () => void;
}) {
  const del = useDeleteAgent(companyId);

  return (
    <Dialog
      open={agent !== null}
      onOpenChange={(next) => {
        if (!next) {
          del.reset();
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {agent?.name}?</DialogTitle>
          <DialogDescription>
            Its access to this company stops at once and its open tasks go back to nobody.
            This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {del.isError && (
          <p className="text-sm text-destructive">{(del.error as Error).message}</p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={del.isPending}
            onClick={() => agent && del.mutate(agent.id, { onSuccess: onClose })}
          >
            {del.isPending ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
