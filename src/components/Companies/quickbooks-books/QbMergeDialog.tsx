import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { QbRule } from '@/api/quickbooksBooks';
import { useMergeQbNames } from '@/hooks/quickbooks-books/useMergeQbNames';
import { useQbMergePreview } from '@/hooks/quickbooks-books/useQbMergePreview';

const count = (n: number) => `${n} transaction${n === 1 ? '' : 's'}`;

/** What dropping one name on another will do in QuickBooks, before it is done. */
export function QbMergeDialog({
  companyId,
  from,
  into,
  onClose,
}: {
  companyId: number;
  from: QbRule;
  into: QbRule;
  onClose: () => void;
}) {
  const preview = useQbMergePreview(companyId, from, into);
  const merge = useMergeQbNames(companyId);
  const p = preview.data;
  const error = preview.error ?? merge.error;
  return (
    <Dialog open onOpenChange={(o) => !o && !merge.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="break-words">
            Merge {from.name} into {into.name}?
          </DialogTitle>
          <DialogDescription>
            QuickBooks is changed at once. This cannot be undone with one click.
          </DialogDescription>
        </DialogHeader>
        {preview.isLoading && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Checking what moves…
          </p>
        )}
        {p && (
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm">
            <li>
              {p.moves ? `${count(p.moves)} ${p.moves === 1 ? 'moves' : 'move'} to ${p.into}` : 'It has no transactions to move'}
              {p.moves > 0 && p.category ? `, in the category ${p.category}.` : '.'}
            </li>
            {p.fields.length > 0 && (
              <li>
                {p.moves === 1 ? 'It gets' : 'They get'} what {p.into} has:
                <ul className="list-disc pl-5 text-muted-foreground">
                  {p.fields.map((f) => (
                    <li key={f.label} className="break-words">
                      {f.value ? `${f.label}: ${f.value}` : `no ${f.label} (theirs is taken off)`}
                    </li>
                  ))}
                  {p.keepOwn > 0 && (
                    <li>
                      {count(p.keepOwn)} split or with products {p.keepOwn === 1 ? 'keeps' : 'keep'}{' '}
                      what is on the lines.
                    </li>
                  )}
                </ul>
              </li>
            )}
            {p.keepTax > 0 && (
              <li>
                {count(p.keepTax)} {p.keepTax === 1 ? 'keeps its' : 'keep their'} sales tax code:{' '}
                {p.into} has none, and one is never taken off. The next Sync gives them a name of
                their own, so set a tax code on {p.into} first if they should stay together.
              </li>
            )}
            <li>Its bank descriptions, phone, email and address go along.</li>
            {p.stays.length ? (
              <li>
                {p.from} stays in QuickBooks, because these cannot be moved:
                <ul className="list-disc pl-5 text-muted-foreground">
                  {p.stays.map((s) => (
                    <li key={s.why}>
                      {s.count}: {s.why}
                    </li>
                  ))}
                </ul>
              </li>
            ) : (
              <li>
                {p.from} is made inactive in QuickBooks, unless older transactions or a balance are
                still under it.
              </li>
            )}
          </ul>
        )}
        {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={merge.isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!p || merge.isPending}
            onClick={() => merge.mutate({ from, into }, { onSuccess: onClose })}
          >
            {merge.isPending && <Loader2 className="size-4 animate-spin" />} Merge
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
