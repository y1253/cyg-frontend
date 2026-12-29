import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useQbReceiptAccounts } from '@/hooks/quickbooks-books/useQbReceiptAccounts';
import { useQbReceipts } from '@/hooks/quickbooks-books/useQbReceipts';
import { useSetQbReceiptAccount } from '@/hooks/quickbooks-books/useSetQbReceiptAccount';

/** Where a receipt with no bank transaction is entered; "Owners Loan Card" unless picked. */
export function QbReceiptAccount({ companyId }: { companyId: number }) {
  const accounts = useQbReceiptAccounts(companyId, true);
  const receipts = useQbReceipts(companyId);
  const save = useSetQbReceiptAccount(companyId);
  const now = receipts.data?.fallback;
  const error = (accounts.error ?? save.error) as Error | null;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        Receipts with no bank transaction go on
        <Select
          value={now?.id ?? null}
          disabled={!accounts.data || save.isPending}
          onValueChange={(v) => v && save.mutate(v)}
        >
          <SelectTrigger size="sm" aria-label="Account for receipts with no bank transaction">
            <SelectValue>{now?.name ?? 'Pick an account'}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {accounts.data?.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {error && <p className="text-xs text-destructive">{error.message}</p>}
    </div>
  );
}
