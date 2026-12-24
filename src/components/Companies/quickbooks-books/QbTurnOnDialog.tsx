import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTurnOnQb } from '@/hooks/quickbooks-books/useTurnOnQb';
import { PeriodStep } from '../qbo-import/PeriodStep';

/** Asks only the date, then brings QuickBooks in. */
export function QbTurnOnDialog({
  companyId,
  open,
  again,
  onClose,
}: {
  companyId: number;
  open: boolean;
  /** The books are on already: it is run once more. */
  again: boolean;
  onClose: () => void;
}) {
  const turnOn = useTurnOnQb(companyId);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{again ? 'Bring QuickBooks in again' : 'Turn on QuickBooks books'}</DialogTitle>
          <DialogDescription>
            This changes the company&rsquo;s real QuickBooks. Names used in several categories get
            one name per category there.
          </DialogDescription>
        </DialogHeader>
        <PeriodStep
          busy={turnOn.isPending}
          label="Bring in QuickBooks transactions since when?"
          hint="Only transactions from this date on are read and shown here. A name with several categories becomes one QuickBooks name per category (Ritas-Food, Ritas-Office Expense), a transaction with several categories goes under “-mix”, and every name stands on its own. Older transactions are not touched. From now on nothing from cygfinance.com reaches this QuickBooks: connect the company’s banks here again so new transactions keep coming."
          action={again ? 'Run again' : 'Turn on'}
          onStart={(since) => turnOn.mutate(since, { onSuccess: onClose })}
        />
        {turnOn.isError && (
          <p className="text-sm text-destructive">{(turnOn.error as Error).message}</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
