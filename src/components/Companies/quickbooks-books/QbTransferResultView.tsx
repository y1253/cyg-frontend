import type { QbTransferResult } from '@/api/quickbooksBooks';

/** What "Turn on" did in QuickBooks, and everything it left alone. */
export function QbTransferResultView({ result }: { result: QbTransferResult }) {
  return (
    <div className="flex flex-col gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs">
      <p>
        {result.transactions} transactions and {result.names} names brought in.{' '}
        {result.made.length
          ? `${result.made.length} names made in QuickBooks, ${result.moved} transactions moved to them.`
          : 'No new names were needed.'}
        {result.madeTopLevel > 0 && ` ${result.madeTopLevel} customers now stand on their own.`}
      </p>
      {result.made.length > 0 && (
        <details>
          <summary className="cursor-pointer font-medium">Names made</summary>
          <p className="mt-1 text-muted-foreground">{result.made.join(', ')}</p>
        </details>
      )}
      {result.skipped.length > 0 && (
        <details open>
          <summary className="cursor-pointer font-medium">
            Left as they are in QuickBooks ({result.skipped.length})
          </summary>
          <ul className="mt-1 max-h-48 list-disc overflow-y-auto pl-4 text-muted-foreground">
            {result.skipped.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
