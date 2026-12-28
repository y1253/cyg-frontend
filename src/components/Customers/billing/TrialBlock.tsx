import { useState } from 'react';
import { Loader2, RotateCcw } from 'lucide-react';
import type { TrialUsage } from '@/api/customerBilling';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useRestartCustomerTrial } from '@/hooks/billing/useRestartCustomerTrial';
import { CostChip } from './CostChip';
import { TrialUsageList } from './TrialUsageList';

interface TrialBlockProps {
  customerId: number;
  trial: TrialUsage;
}

export function TrialBlock({ customerId, trial }: TrialBlockProps) {
  const restart = useRestartCustomerTrial(customerId);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="grid gap-3 rounded-lg border border-violet-100 bg-violet-50/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">
          Free trial
          {trial.over && <span className="ml-2 text-xs font-medium text-red-700">used up</span>}
        </p>
        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setConfirm(true)}>
          <RotateCcw size={13} /> Restart trial
        </Button>
      </div>
      {trial.limitBy === 'COST' ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <CostChip {...trial.cost} />
          <span className="text-muted-foreground text-xs">AI, texts and calls since the trial started (USD)</span>
        </div>
      ) : (
        <TrialUsageList trial={trial} bars />
      )}
      {restart.error && <p className="text-destructive text-xs">{restart.error.message}</p>}

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Restart the free trial?</DialogTitle>
            <DialogDescription>
              The customer gets the whole trial again — usage counts from now, and they are told again when it runs out.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              disabled={restart.isPending}
              className="gap-2"
              onClick={() => restart.mutate(undefined, { onSuccess: () => setConfirm(false) })}
            >
              {restart.isPending && <Loader2 size={14} className="animate-spin" />}
              Restart trial
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
