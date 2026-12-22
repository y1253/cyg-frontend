import type { BankCell, BankColumn } from '@/api/bankTransactions';
import { useSaveBankAnswer } from '@/hooks/bank/useSaveBankAnswer';
import { useAddColumnOption } from '@/hooks/customer-rules/useAddColumnOption';
import { canAddOption } from '@/lib/custom-columns';
import { ColumnCell } from './ColumnCell';

/** step11 part 4: a transaction's (or split's) answer on the Bank transactions tab. */
export function BankCustomCell({
  companyId,
  column,
  rowId,
  cell,
  canEdit,
}: {
  companyId: number;
  column: BankColumn;
  rowId: number;
  cell: BankCell | undefined;
  canEdit: boolean;
}) {
  const save = useSaveBankAnswer(companyId);
  const addOption = useAddColumnOption(companyId);
  return (
    <ColumnCell
      column={column}
      cell={cell}
      canEdit={canEdit}
      serverError={save.error instanceof Error ? save.error.message : null}
      onStartEdit={() => save.reset()}
      onSave={(v) => save.mutate({ id: rowId, columnId: column.id, ...v })}
      onAddOption={
        canAddOption(column)
          ? (label) => addOption.mutateAsync({ columnId: column.id, label })
          : undefined
      }
    />
  );
}
