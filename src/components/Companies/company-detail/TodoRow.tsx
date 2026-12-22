import { useEffect, useRef, useState } from 'react';
import { Bot, ChevronDown, ChevronUp, RefreshCw, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { TodoItem } from '@/api/companies';
import type { AppTaskSchedule } from '@/api/taskSchedules';
import { CompletionCheckbox } from './CompletionCheckbox';
import { ConfirmDialog } from './ConfirmDialog';
import { CycleBadge } from './CycleBadge';
import { getCollapsedTodoIds, saveCollapsedTodoId, getTodoUrgency, urgencyBadge, rowBg, overdueLabel, formatDate } from './company-detail-utils';
import { renderWithLinks } from './render-with-links';

// ─── Todo row ─────────────────────────────────────────────────────────────────

interface TodoRowProps {
  todo: TodoItem;
  schedule: AppTaskSchedule | null;
  adminNote: string | null;
  userNote: string | null;
  isAdmin: boolean;
  isImportant: boolean;
  onToggle: () => void;
  togglePending: boolean;
  onDelete: () => void;
  onSetCycle: (cycle: number) => void;
  onRemoveCycle: () => void;
  onSnooze: (days: number) => void;
  /** Other OPEN todos of the same task in this company — offers "Complete all". */
  sameTaskOpenCount?: number;
  onResolveAllOfTask?: () => void;
  expandSignal?: { expanded: boolean; seq: number };
}

export function TodoRow({
  todo,
  schedule,
  adminNote,
  userNote,
  isAdmin,
  isImportant,
  onToggle,
  togglePending,
  onDelete,
  onSetCycle,
  onRemoveCycle,
  onSnooze,
  sameTaskOpenCount = 0,
  onResolveAllOfTask,
  expandSignal,
}: TodoRowProps) {
  const [expanded, setExpanded] = useState(() => !getCollapsedTodoIds().has(todo.id));

  useEffect(() => {
    if (expandSignal && expandSignal.seq > 0) {
      setExpanded(expandSignal.expanded);
      saveCollapsedTodoId(todo.id, !expandSignal.expanded);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandSignal?.seq]);
  const [addCycleOpen, setAddCycleOpen] = useState(false);
  const [cycleInput, setCycleInput] = useState('30');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRemoveCycle, setConfirmRemoveCycle] = useState(false);
  const [confirmResolve, setConfirmResolve] = useState(false);
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const [snoozeDaysInput, setSnoozeDaysInput] = useState('2');

  // `celebrating` fires immediately on click (particles + spring)
  const [celebrating, setCelebrating] = useState(false);
  // `rowPulse` fires when the server confirms resolve (checkmark draw + row glow)
  const [rowPulse, setRowPulse] = useState(false);
  const prevResolved = useRef(todo.resolved);

  useEffect(() => {
    if (!prevResolved.current && todo.resolved) {
      setRowPulse(true);
      const t = setTimeout(() => setRowPulse(false), 1600);
      return () => clearTimeout(t);
    }
    prevResolved.current = todo.resolved;
  }, [todo.resolved]);

  const isRecurring = !!todo.scheduleId;
  const tier = getTodoUrgency(todo.dueDate);
  const badge = urgencyBadge[tier];
  const bg = todo.resolved
    ? 'border-border bg-muted/20 opacity-70'
    : rowBg(tier, isRecurring, isImportant);

  const hasDescription = !!todo.task.description;
  const hasNote = !!adminNote || !!userNote;

  function handleToggle() {
    if (!todo.resolved) {
      setConfirmResolve(true);
    } else {
      onToggle();
    }
  }

  function doResolve() {
    setCelebrating(true);
    setTimeout(() => setCelebrating(false), 1200);
    onToggle();
    setConfirmResolve(false);
  }

  function doResolveAll() {
    setCelebrating(true);
    setTimeout(() => setCelebrating(false), 1200);
    onResolveAllOfTask?.();
    setConfirmResolve(false);
  }

  return (
    <>
      <div className={`rounded-lg border px-4 py-3 transition-all ${bg} ${rowPulse ? 'animate-todo-row-pulse' : ''}`}>
        {/* Main row */}
        <div className="flex items-center gap-3">
          <CompletionCheckbox
            resolved={todo.resolved}
            pending={togglePending}
            celebrating={celebrating || rowPulse}
            onToggle={handleToggle}
          />

          {/* Cycle badge */}
          {isRecurring && schedule && !todo.resolved && (
            <CycleBadge schedule={schedule} />
          )}

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {isImportant && !todo.resolved && (
                <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded border bg-amber-50 text-amber-700 border-amber-300 shrink-0">
                  Important
                </span>
              )}
              <p className={`text-sm font-medium leading-snug flex items-center gap-2 ${todo.resolved ? 'line-through text-muted-foreground' : ''}`}>
                {todo.task.orderNumber != null && (
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-teal-100 text-teal-700 text-[10px] font-semibold shrink-0">
                    {todo.task.orderNumber}
                  </span>
                )}
                {todo.task.title}
              </p>
              {!todo.resolved && badge.label && (
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${badge.className}`}>
                  {(tier === 'overdue' || tier === 'urgent') && todo.dueDate ? overdueLabel(todo.dueDate) : badge.label}
                </span>
              )}
              {todo.assignedAgent && (
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border bg-[#3BBFB4]/10 text-teal-800 border-[#3BBFB4]/40"
                  title={todo.resolved ? `Done by ${todo.assignedAgent.name}` : `${todo.assignedAgent.name} is on it`}
                >
                  <Bot className="size-3" />
                  {todo.assignedAgent.name}
                </span>
              )}
            </div>
            {!todo.resolved && todo.dueDate && (
              <p className="text-xs text-muted-foreground mt-0.5">
                Due {formatDate(todo.dueDate)}
              </p>
            )}
            {todo.resolved && todo.resolvedAt && (
              <p className="text-xs text-muted-foreground mt-0.5">
                Resolved {formatDate(todo.resolvedAt)}
              </p>
            )}
            {!expanded && adminNote && (
              <p className="text-xs text-amber-600 mt-0.5 truncate">
                📝 {adminNote.length > 45 ? adminNote.slice(0, 45) + '…' : adminNote}
              </p>
            )}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Details expand */}
            {(hasDescription || hasNote) && (
              <button
                type="button"
                onClick={() => setExpanded(v => { const next = !v; saveCollapsedTodoId(todo.id, !next); return next; })}
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-0.5 px-1"
              >
                {expanded ? <><ChevronUp size={13} /> Hide</> : <><ChevronDown size={13} /> Details</>}
              </button>
            )}

            {/* Snooze button — available to all users when task is snoozable */}
            {todo.task.isSnoozable && !todo.resolved && (
              <button
                type="button"
                title="Snooze"
                onClick={() => { setSnoozeOpen(v => !v); setSnoozeDaysInput('2'); }}
                className={`h-7 px-2 rounded text-[11px] font-semibold transition-colors ${
                  snoozeOpen
                    ? 'text-slate-700 bg-slate-100 border border-slate-300'
                    : 'text-muted-foreground hover:text-slate-700 hover:bg-slate-50 border border-transparent'
                }`}
              >
                Snooze
              </button>
            )}

            {/* Admin actions */}
            {isAdmin && !todo.resolved && (
              <>
                {isRecurring ? (
                  <button
                    type="button"
                    title="Remove cycle"
                    onClick={() => setConfirmRemoveCycle(true)}
                    className="w-7 h-7 flex items-center justify-center rounded text-blue-500 hover:bg-blue-100 transition-colors"
                  >
                    <X size={13} />
                  </button>
                ) : (
                  <button
                    type="button"
                    title="Make recurring"
                    onClick={() => { setAddCycleOpen(v => !v); setCycleInput('30'); }}
                    className="w-7 h-7 flex items-center justify-center rounded text-muted-foreground hover:text-blue-600 hover:bg-blue-50 transition-colors"
                  >
                    <RefreshCw size={13} />
                  </button>
                )}
                <button
                  type="button"
                  title="Delete task"
                  onClick={() => setConfirmDelete(true)}
                  className="w-7 h-7 flex items-center justify-center rounded text-muted-foreground hover:text-destructive hover:bg-red-50 transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Expanded description + note */}
        {expanded && (hasDescription || hasNote) && (
          <div className="mt-2 ml-8 border-t border-border/50 pt-2 flex flex-col gap-1.5">
            {hasDescription && (
              <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {todo.task.description}
              </p>
            )}
            {adminNote && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 whitespace-pre-wrap leading-relaxed">
                📝 {renderWithLinks(adminNote)}
              </p>
            )}
            {userNote && (
              <p className="text-xs text-teal-700 bg-teal-50 border border-teal-200 rounded px-2 py-1 whitespace-pre-wrap leading-relaxed">
                🗒️ {renderWithLinks(userNote)}
              </p>
            )}
          </div>
        )}

        {/* Inline add-cycle form */}
        {addCycleOpen && !isRecurring && (
          <div className="mt-2 ml-8 flex items-center gap-2 border-t border-border/50 pt-2">
            <span className="text-xs text-muted-foreground">Repeat every</span>
            <Input
              type="number"
              min={1}
              value={cycleInput}
              onChange={e => setCycleInput(e.target.value)}
              className="h-7 w-20 text-xs px-2"
              autoFocus
            />
            <span className="text-xs text-muted-foreground">days</span>
            <Button
              size="sm"
              className="h-7 text-xs px-2"
              onClick={() => {
                const n = Number(cycleInput);
                if (n >= 1) { onSetCycle(n); setAddCycleOpen(false); }
              }}
            >
              Set
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs px-2"
              onClick={() => setAddCycleOpen(false)}
            >
              Cancel
            </Button>
          </div>
        )}

        {/* Inline snooze form */}
        {snoozeOpen && todo.task.isSnoozable && !todo.resolved && (
          <div className="mt-2 ml-8 flex flex-col gap-2 border-t border-border/50 pt-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-muted-foreground">Snooze for</span>
              {[1, 2, 3, 7].map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSnoozeDaysInput(String(d))}
                  className={`h-6 px-2 rounded text-xs transition-colors ${
                    snoozeDaysInput === String(d)
                      ? 'bg-slate-200 text-slate-800 font-medium'
                      : 'text-muted-foreground hover:bg-slate-100'
                  }`}
                >
                  {d}d
                </button>
              ))}
              <Input
                type="number"
                min={1}
                max={90}
                value={snoozeDaysInput}
                onChange={e => setSnoozeDaysInput(e.target.value)}
                className="h-7 w-16 text-xs px-2"
                placeholder="days"
              />
              <span className="text-xs text-muted-foreground">days</span>
              <Button
                size="sm"
                className="h-7 text-xs px-2"
                onClick={() => {
                  const n = Number(snoozeDaysInput);
                  if (n >= 1) { onSnooze(n); setSnoozeOpen(false); }
                }}
              >
                Snooze
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs px-2"
                onClick={() => setSnoozeOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Resolve confirm */}
      <Dialog open={confirmResolve} onOpenChange={setConfirmResolve}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Complete Task?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Confirm that you've completed{' '}
            <span className="font-semibold text-foreground">{todo.task.title}</span>
            {todo.dueDate && (
              <>
                {' '}due on{' '}
                <span className="font-semibold text-foreground">
                  {new Date(todo.dueDate.slice(0, 10) + 'T00:00:00').toLocaleDateString('en-CA', {
                    year: 'numeric', month: 'long', day: 'numeric',
                  })}
                </span>
              </>
            )}
            .
          </p>
          {sameTaskOpenCount > 0 && onResolveAllOfTask && (
            <p className="text-sm text-muted-foreground">
              This task is open{' '}
              <span className="font-semibold text-foreground">
                {sameTaskOpenCount} more time{sameTaskOpenCount === 1 ? '' : 's'}
              </span>{' '}
              in this company.
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2 mt-2">
            <Button variant="outline" size="sm" onClick={() => setConfirmResolve(false)}>Cancel</Button>
            {sameTaskOpenCount > 0 && onResolveAllOfTask && (
              <Button size="sm" variant="outline" className="border-teal-600 text-teal-700 hover:bg-teal-50" onClick={doResolveAll}>
                Complete all ({sameTaskOpenCount + 1})
              </Button>
            )}
            <Button size="sm" className="bg-teal-600 hover:bg-teal-700 text-white" onClick={doResolve}>
              Mark Complete
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove cycle confirm */}
      <ConfirmDialog
        open={confirmRemoveCycle}
        onOpenChange={setConfirmRemoveCycle}
        title="Remove Recurrence"
        confirmLabel="Remove"
        onConfirm={() => { onRemoveCycle(); setConfirmRemoveCycle(false); }}
      >
        Stop recurring for <span className="font-medium text-foreground">{todo.task.title}</span>?
        This todo stays open but won't repeat after it's resolved.
      </ConfirmDialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete Task"
        confirmLabel="Delete"
        onConfirm={() => { onDelete(); setConfirmDelete(false); }}
      >
        Delete <span className="font-medium text-foreground">{todo.task.title}</span> from this company?
      </ConfirmDialog>
    </>
  );
}
