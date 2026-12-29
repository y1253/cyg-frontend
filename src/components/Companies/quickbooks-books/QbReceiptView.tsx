import { Badge } from '@/components/ui/badge';
import type { QbReceiptDetail } from '@/api/quickbooksReceipts';
import { QbReceiptPicture } from './QbReceiptPicture';
import { fmtDay, money } from './receipt-form';

/** A receipt that needs nothing any more: what was read and where it went. */
export function QbReceiptView({
  companyId,
  receipt: r,
}: {
  companyId: number;
  receipt: QbReceiptDetail;
}) {
  const facts: Array<[string, string | null]> = [
    ['Date', r.date && fmtDay(r.date)],
    ['Card', r.cardLast4 && `ending ${r.cardLast4}`],
    ['Tax', r.tax === null ? null : money(r.tax)],
    ['Tip', r.tip === null ? null : money(r.tip)],
    ['Total', r.total === null ? null : `${money(r.total)} ${r.currency ?? ''}`],
    [
      r.created ? 'Entered as' : 'Matched to',
      r.transaction &&
        [
          r.transaction.name,
          r.transaction.date && fmtDay(r.transaction.date),
          money(r.transaction.amount),
          r.transaction.account,
          r.transaction.deleted ? 'deleted in QuickBooks' : null,
        ]
          .filter(Boolean)
          .join(' · '),
    ],
  ];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {r.fileRemoved ? (
        <p className="rounded-md border bg-muted/40 p-4 text-sm text-muted-foreground">
          Its file was removed from the transaction.
        </p>
      ) : (
        <QbReceiptPicture companyId={companyId} file={r.file} />
      )}
      <div className="flex min-w-0 flex-col gap-3">
        {r.reason && <p className="text-sm break-words text-amber-700">{r.reason}</p>}
        {r.attachError && (
          <p className="text-sm break-words text-destructive">
            The file is not in QuickBooks yet: {r.attachError}
          </p>
        )}
        <dl className="grid grid-cols-2 gap-2">
          {facts.map(
            ([label, value]) =>
              value && (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-sm break-words">{value}</dd>
                </div>
              ),
          )}
        </dl>
        <ul className="divide-y rounded-md border text-sm">
          {r.lines.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-2 px-3 py-1.5">
              <span className="min-w-0 flex-1 break-words">{l.name}</span>
              {l.category && (
                <Badge variant="outline" className="font-normal">
                  {l.category}
                </Badge>
              )}
              <span className="tabular-nums">{money(l.amount)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
