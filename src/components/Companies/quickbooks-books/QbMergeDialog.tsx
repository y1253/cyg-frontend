import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
  /** undefined = not touched: the server picks (on for a "-mix", and when no real split is lost). */
  const [join, setJoin] = useState<boolean>();
  const preview = useQbMergePreview(companyId, from, into, join);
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
            {p.splits > 0 && !p.joinSplits && from.nameId !== into.nameId && (
              <li>
                {count(p.splits)} split into several lines {p.splits === 1 ? 'stays' : 'stay'} in a
                &ldquo;-mix&rdquo; name.
              </li>
            )}
            {p.closedAccounts?.map((a) => (
              <li key={a.name} className="break-words">
                {a.name} is closed in QuickBooks: it is opened, the changes are made, and it is
                closed again. No amount changes.
                {a.balance !== 0 && (
                  <span className="block text-amber-700">
                    {a.balance === null
                      ? 'Its balance could not be read. If it is not 0,'
                      : `It already has a balance of ${a.balance.toFixed(2)}.`}{' '}
                    QuickBooks may add its own entry when it is closed again.
                  </span>
                )}
              </li>
            ))}
            <li>Its bank descriptions, phone, email and address go along.</li>
            {p.stays.length ? (
              <li>
                {p.from} stays in QuickBooks, because these stay under it:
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
        {p && p.splits > 0 && (
          <label className="flex items-start gap-2 rounded-md border p-3 text-sm">
            <Checkbox
              className="mt-0.5"
              checked={p.joinSplits}
              disabled={merge.isPending || preview.isFetching}
              onCheckedChange={(v) => setJoin(v === true)}
            />
            <span>
              Give every line of the {count(p.splits)} that {p.splits === 1 ? 'is' : 'are'} split
              the category and fields of {p.into}, so {p.splits === 1 ? 'it joins' : 'they join'} it.
              {p.splitsDiffer && (
                <span className="block text-amber-700">
                  Their lines are in different categories now: that split is lost.
                </span>
              )}
            </span>
          </label>
        )}
        {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={merge.isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!p || preview.isFetching || merge.isPending}
            onClick={() =>
              merge.mutate({ from, into, joinSplits: p!.joinSplits }, { onSuccess: onClose })
            }
          >
            {merge.isPending && <Loader2 className="size-4 animate-spin" />} Merge
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
