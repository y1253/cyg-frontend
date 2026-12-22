import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AppTask } from '@/api/tasks';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ORDINALS = ['', '1st', '2nd', '3rd', '4th'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatTaskCycle(task: AppTask): string {
  switch (task.defaultCycleType) {
    case 'MONTHLY_DATE':
      return `Every ${ORDINALS[task.defaultCycleDay ?? 1] ?? `${task.defaultCycleDay}th`} of the month`;
    case 'WEEKLY_DAY':
      return `Every ${WEEKDAYS[task.defaultCycleDay ?? 0]}`;
    case 'MONTHLY_WEEKDAY':
      return `Every ${ORDINALS[task.defaultCycleNth ?? 1] ?? `${task.defaultCycleNth}th`} ${WEEKDAYS[task.defaultCycleDay ?? 0]}`;
    case 'QUARTERLY':
      return `Every quarter (${ORDINALS[task.defaultCycleDay ?? 1] ?? `${task.defaultCycleDay}th`} of month)`;
    case 'YEARLY':
      return `Yearly on ${MONTHS[(task.defaultCycleNth ?? 1) - 1]} ${ORDINALS[task.defaultCycleDay ?? 1] ?? `${task.defaultCycleDay}th`}`;
    default:
      return `Every ${task.defaultCycle}d`;
  }
}

interface TaskRowProps {
  task: AppTask;
  onEdit: () => void;
  onDelete: () => void;
  onToggleImportant: () => void;
  onToggleCanBeDisabled: () => void;
  onToggleSnoozable: () => void;
  onSetOrderNumber: (n: number | null, onError: (msg: string) => void) => void;
}

export function TaskRow({
  task,
  onEdit,
  onDelete,
  onToggleImportant,
  onToggleCanBeDisabled,
  onToggleSnoozable,
  onSetOrderNumber,
}: TaskRowProps) {
  const [numInput, setNumInput] = useState(task.orderNumber != null ? String(task.orderNumber) : '');
  const [orderNumError, setOrderNumError] = useState<string | null>(null);

  useEffect(() => {
    // Re-sync the number box when the saved number changes underneath it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNumInput(task.orderNumber != null ? String(task.orderNumber) : '');
  }, [task.orderNumber]);

  function handleNumBlur() {
    const trimmed = numInput.trim();
    if (trimmed === '') {
      onSetOrderNumber(null, (msg) => setOrderNumError(msg));
    } else {
      const n = parseInt(trimmed, 10);
      if (!isNaN(n) && n >= 1) {
        onSetOrderNumber(n, (msg) => {
          setOrderNumError(msg);
          setNumInput(task.orderNumber != null ? String(task.orderNumber) : '');
        });
      } else {
        setNumInput(task.orderNumber != null ? String(task.orderNumber) : '');
      }
    }
  }

  return (
    // Wraps below `sm`: the order-number field, the title block and five action buttons
    // are ~520px of content, so the actions take their own line rather than squeezing
    // the title to nothing.
    <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-background px-4 py-3">
      <div className="flex flex-col items-center gap-0.5 shrink-0">
        <input
          type="number"
          min={1}
          value={numInput}
          onChange={e => { setNumInput(e.target.value); setOrderNumError(null); }}
          onBlur={handleNumBlur}
          onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
          placeholder="—"
          title="Order number"
          className={`w-12 h-7 text-center text-xs rounded border bg-background px-1 focus:outline-none focus:ring-1 focus:ring-ring [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${orderNumError ? 'border-red-400 focus:ring-red-300' : 'border-input'}`}
        />
        {orderNumError && (
          <span className="text-[10px] text-red-500 text-center leading-tight max-w-[60px]">{orderNumError}</span>
        )}
      </div>
      <div className="min-w-0 flex-1 basis-40">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <p className="font-medium text-sm">{task.title}</p>
          <span className="text-xs text-muted-foreground">{formatTaskCycle(task)}</span>
          <span className="text-xs text-muted-foreground">
            {task.openTodos} open {task.openTodos === 1 ? 'todo' : 'todos'}
          </span>
        </div>
        {task.description && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{task.description}</p>
        )}
      </div>

      <div className="flex w-full shrink-0 flex-wrap items-center justify-end gap-1 sm:w-auto sm:flex-nowrap">
        <button
          type="button"
          onClick={onToggleImportant}
          className={`h-7 px-2 rounded text-[11px] font-semibold transition-colors ${
            task.isImportant
              ? 'text-amber-700 bg-amber-100 hover:bg-amber-200 border border-amber-300'
              : 'text-muted-foreground hover:text-amber-700 hover:bg-amber-50 border border-transparent'
          }`}
        >
          Important
        </button>
        <button
          type="button"
          onClick={onToggleCanBeDisabled}
          className={`h-7 px-2 rounded text-[11px] font-semibold transition-colors ${
            task.canBeDisabled
              ? 'text-blue-700 bg-blue-100 hover:bg-blue-200 border border-blue-300'
              : 'text-muted-foreground hover:text-blue-700 hover:bg-blue-50 border border-transparent'
          }`}
        >
          Can disable
        </button>
        <button
          type="button"
          onClick={onToggleSnoozable}
          className={`h-7 px-2 rounded text-[11px] font-semibold transition-colors ${
            task.isSnoozable
              ? 'text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300'
              : 'text-muted-foreground hover:text-slate-700 hover:bg-slate-50 border border-transparent'
          }`}
        >
          Snoozable
        </button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
          title="Edit"
          onClick={onEdit}
        >
          <Pencil size={15} />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
          title="Delete"
          onClick={onDelete}
        >
          <Trash2 size={15} />
        </Button>
      </div>
    </div>
  );
}
