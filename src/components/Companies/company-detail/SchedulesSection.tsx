import { useState } from 'react';
import { format } from 'date-fns';
import { Ban, CalendarIcon, ChevronDown, ChevronUp, Pencil, Power, RefreshCw, Trash2, X } from 'lucide-react';
import { MonthDaySelect } from '@/components/ui/MonthDaySelect';
import { SearchInput } from '@/components/ui/SearchInput';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { AppTaskSchedule } from '@/api/taskSchedules';
import { DictateButton } from '@/components/Companies/DictateButton';
import { useToggleSchedule } from '@/hooks/tasks/useToggleSchedule';
import { useToggleScheduleImportant } from '@/hooks/tasks/useToggleScheduleImportant';
import { useUpdateSchedule } from '@/hooks/tasks/useUpdateSchedule';
import { useUpdateScheduleUserNote } from '@/hooks/tasks/useUpdateScheduleUserNote';
import { CYCLE_TYPE_LABELS, DEFAULT_TIME_OF_DAY, timeOfDayLabel } from '@/lib/cycle';
import { indexedSelectItems, selectItems } from '@/lib/select-items';
import { ConfirmDialog } from './ConfirmDialog';
import { formatDate, WEEKDAYS, ordinal, formatCycle, MONTHS } from './company-detail-utils';
import { renderWithLinks } from './render-with-links';

// ─── Schedules section (admin only) ──────────────────────────────────────────

interface SchedulesSectionProps {
  companyId: number;
  schedules: AppTaskSchedule[];
  isAdmin: boolean;
  onDeleteSchedule: (id: number) => void;
}

type CycleTypeLocal = 'DAYS' | 'MONTHLY_DATE' | 'WEEKLY_DAY' | 'MONTHLY_WEEKDAY' | 'QUARTERLY' | 'YEARLY';

export function SchedulesSection({
  companyId,
  schedules,
  isAdmin,
  onDeleteSchedule,
}: SchedulesSectionProps) {
  const updateMutation = useUpdateSchedule(companyId);
  const toggleMutation = useToggleSchedule(companyId);
  const toggleImportantMutation = useToggleScheduleImportant(companyId);
  const updateUserNoteMutation = useUpdateScheduleUserNote(companyId);
  const [confirmDeleteScheduleId, setConfirmDeleteScheduleId] = useState<number | null>(null);

  const [editId, setEditId] = useState<number | null>(null);
  const [editCycleType, setEditCycleType] = useState<CycleTypeLocal>('DAYS');
  const [editCycle, setEditCycle] = useState('');
  const [editCycleDay, setEditCycleDay] = useState(0);
  const [editCycleNth, setEditCycleNth] = useState(1);
  const [editNote, setEditNote] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editTimeOfDay, setEditTimeOfDay] = useState(DEFAULT_TIME_OF_DAY);
  const [userNoteEditId, setUserNoteEditId] = useState<number | null>(null);
  const [userNoteInput, setUserNoteInput] = useState('');
  const [search, setSearch] = useState('');
  // Schedules whose task description is expanded. Same shape as `revealed` in
  // LinksSection — collapsed is the default, so an empty set is the right start.
  const [expandedDesc, setExpandedDesc] = useState<Set<number>>(new Set());
  const toggleDesc = (id: number) =>
    setExpandedDesc(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const query = search.trim().toLowerCase();
  const filtered = query
    ? schedules.filter(
        s =>
          s.task.title.toLowerCase().includes(query) ||
          (s.task.description ?? '').toLowerCase().includes(query) ||
          (s.note ?? '').toLowerCase().includes(query),
      )
    : schedules;

  const byOrderNumber = (a: AppTaskSchedule, b: AppTaskSchedule) => {
    const an = a.task.orderNumber ?? Infinity;
    const bn = b.task.orderNumber ?? Infinity;
    if (an !== bn) return an - bn;
    return a.task.title.localeCompare(b.task.title);
  };
  const active = filtered.filter(s => !s.deletedAt).sort(byOrderNumber);
  const disabled = filtered.filter(s => !!s.deletedAt).sort(byOrderNumber);

  if (schedules.length === 0) {
    return <p className="text-sm text-muted-foreground">No recurring schedules set up for this company yet.</p>;
  }

  function renderSchedule(s: AppTaskSchedule) {
    const isDisabled = !!s.deletedAt;
    const isCustom = !!s.isManuallyAdded;
    return (
      <div
        key={s.id}
        className={`rounded-lg border px-4 py-3 flex items-start gap-3 transition-opacity ${
          isDisabled
            ? 'bg-muted/40 border-muted-foreground/20 opacity-60'
            : isCustom
            ? 'bg-teal-50/60 border-teal-200'
            : 'bg-blue-50/60 border-blue-200'
        }`}
      >
        <RefreshCw
          size={14}
          className={`shrink-0 mt-1 ${isDisabled ? 'text-muted-foreground' : isCustom ? 'text-teal-500' : 'text-blue-500'}`}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className={`text-sm font-medium leading-snug flex items-center gap-2 ${isDisabled ? 'line-through text-muted-foreground' : ''}`}>
              {s.task.orderNumber != null && (
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-teal-100 text-teal-700 text-[10px] font-semibold shrink-0">
                  {s.task.orderNumber}
                </span>
              )}
              {s.task.title}
            </p>
            {isCustom && !isDisabled && (
              <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded border bg-teal-50 text-teal-700 border-teal-300">
                Custom
              </span>
            )}
            {s.isImportant && !isDisabled && (
              <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded border bg-amber-50 text-amber-700 border-amber-300">
                Important
              </span>
            )}
          </div>
          {editId === s.id ? (
            <div className="flex flex-col gap-2 mt-1.5">
              {/* Cycle type selector */}
              <Select items={CYCLE_TYPE_LABELS} value={editCycleType} onValueChange={v => setEditCycleType(v as CycleTypeLocal)}>
                <SelectTrigger className="h-7 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CYCLE_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Contextual cycle inputs */}
              {editCycleType === 'DAYS' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Every</span>
                  <Input
                    type="number"
                    min={1}
                    value={editCycle}
                    onChange={e => setEditCycle(e.target.value)}
                    className="h-7 w-20 text-xs px-2"
                    autoFocus
                  />
                  <span className="text-xs text-muted-foreground">days</span>
                </div>
              )}
              {editCycleType === 'MONTHLY_DATE' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Day</span>
                  <MonthDaySelect
                    value={editCycleDay}
                    onChange={setEditCycleDay}
                    className="h-7 w-36 text-xs"
                  />
                  <span className="text-xs text-muted-foreground">of each month</span>
                </div>
              )}
              {editCycleType === 'WEEKLY_DAY' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Every</span>
                  <Select items={indexedSelectItems(WEEKDAYS)} value={String(editCycleDay)} onValueChange={v => setEditCycleDay(Number(v))}>
                    <SelectTrigger className="h-7 text-xs w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {WEEKDAYS.map((day, i) => (
                        <SelectItem key={i} value={String(i)}>{day}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {editCycleType === 'MONTHLY_WEEKDAY' && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-muted-foreground">Every</span>
                  <Select items={selectItems([1, 2, 3, 4], n => n, n => ordinal(n))} value={String(editCycleNth)} onValueChange={v => setEditCycleNth(Number(v))}>
                    <SelectTrigger className="h-7 text-xs w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4].map(n => (
                        <SelectItem key={n} value={String(n)}>{ordinal(n)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select items={indexedSelectItems(WEEKDAYS)} value={String(editCycleDay)} onValueChange={v => setEditCycleDay(Number(v))}>
                    <SelectTrigger className="h-7 text-xs w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {WEEKDAYS.map((day, i) => (
                        <SelectItem key={i} value={String(i)}>{day}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {editCycleType === 'QUARTERLY' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Day</span>
                  <MonthDaySelect
                    value={editCycleDay}
                    onChange={setEditCycleDay}
                    className="h-7 w-36 text-xs"
                  />
                  <span className="text-xs text-muted-foreground">of month (every 3 months)</span>
                </div>
              )}
              {editCycleType === 'YEARLY' && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Select items={selectItems(MONTHS, (_, i) => i + 1, m => m.label)} value={String(editCycleNth)} onValueChange={v => setEditCycleNth(Number(v))}>
                    <SelectTrigger className="h-7 text-xs w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTHS.map((m, i) => (
                        <SelectItem key={i + 1} value={String(i + 1)}>{m.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <MonthDaySelect
                    value={editCycleDay}
                    onChange={setEditCycleDay}
                    className="h-7 w-36 text-xs"
                  />
                </div>
              )}

              <Textarea
                value={editNote}
                onChange={e => setEditNote(e.target.value)}
                placeholder="Company-specific note (optional)…"
                className="text-xs min-h-[4.5rem]"
              />
              <DictateButton
                onText={(text) =>
                  setEditNote((c) => (c.trim() ? `${c.trim()} ${text}` : text))
                }
              />
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">Start date (optional)</span>
                <div className="flex items-center gap-1.5">
                  <Popover>
                    <PopoverTrigger className="inline-flex h-7 items-center gap-1.5 w-44 justify-start rounded-md border border-input bg-background px-2 text-xs font-normal shadow-xs hover:bg-accent hover:text-accent-foreground">
                      <CalendarIcon size={12} />
                      {editStartDate
                        ? format(new Date(editStartDate + 'T00:00:00'), 'MMM d, yyyy')
                        : 'Pick a date'}
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={editStartDate ? new Date(editStartDate + 'T00:00:00') : undefined}
                        onSelect={date => setEditStartDate(date ? format(date, 'yyyy-MM-dd') : '')}
                        captionLayout="dropdown"
                        startMonth={new Date(2020, 0)}
                        endMonth={new Date(new Date().getFullYear() + 3, 11)}
                        classNames={{ today: 'rounded-md bg-muted text-foreground ring-2 ring-primary/50' }}
                      />
                    </PopoverContent>
                  </Popover>
                  {editStartDate && (
                    <button
                      type="button"
                      onClick={() => setEditStartDate('')}
                      className="text-muted-foreground hover:text-foreground"
                      title="Clear start date"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground">Past dates will backfill all todos up to today.</p>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">Time (New York)</span>
                <Input
                  type="time"
                  value={editTimeOfDay}
                  onChange={e => setEditTimeOfDay(e.target.value)}
                  className="h-7 w-32 text-xs"
                />
                <p className="text-[10px] text-muted-foreground">The task appears at this time on its due day.</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  className="h-7 text-xs px-2"
                  disabled={updateMutation.isPending}
                  onClick={() => {
                    const payload: {
                      id: number;
                      cycleType: CycleTypeLocal;
                      cycle?: number;
                      cycleDay?: number | null;
                      cycleNth?: number | null;
                      note: string | null;
                      startDate: string | null;
                      timeOfDay: string;
                    } = {
                      id: s.id,
                      cycleType: editCycleType,
                      note: editNote.trim() || null,
                      startDate: editStartDate || null,
                      timeOfDay: editTimeOfDay || DEFAULT_TIME_OF_DAY,
                    };

                    if (editCycleType === 'DAYS') {
                      const n = Number(editCycle);
                      if (n < 1) return;
                      payload.cycle = n;
                      payload.cycleDay = null;
                      payload.cycleNth = null;
                    } else if (editCycleType === 'MONTHLY_DATE') {
                      payload.cycleDay = editCycleDay;
                      payload.cycleNth = null;
                    } else if (editCycleType === 'WEEKLY_DAY') {
                      payload.cycleDay = editCycleDay;
                      payload.cycleNth = null;
                    } else if (editCycleType === 'QUARTERLY') {
                      payload.cycleDay = editCycleDay;
                      payload.cycleNth = null;
                    } else if (editCycleType === 'YEARLY') {
                      payload.cycleDay = editCycleDay;
                      payload.cycleNth = editCycleNth;
                    } else {
                      payload.cycleDay = editCycleDay;
                      payload.cycleNth = editCycleNth;
                    }

                    updateMutation.mutate(payload as Parameters<typeof updateMutation.mutate>[0], { onSuccess: () => setEditId(null) });
                  }}
                >
                  {updateMutation.isPending ? 'Saving…' : 'Save'}
                </Button>
                <Button size="sm" variant="ghost" className="h-7 text-xs px-2" onClick={() => setEditId(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-0.5">
              <p className="text-xs text-muted-foreground">{formatCycle(s)}</p>
              {s.nextTodoDate && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Next: {formatDate(s.nextTodoDate)} · {timeOfDayLabel(s.timeOfDay)}
                </p>
              )}
              {isAdmin && s.startDate && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Start date: {formatDate(s.startDate)}
                </p>
              )}
              {/* Full task description, collapsed by default — mirrors the
                  Details/Hide toggle on the Tasks tab. */}
              {s.task.description && (
                <>
                  <button
                    type="button"
                    onClick={() => toggleDesc(s.id)}
                    className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-0.5 mt-1"
                  >
                    {expandedDesc.has(s.id) ? (
                      <><ChevronUp size={13} /> Hide</>
                    ) : (
                      <><ChevronDown size={13} /> Details</>
                    )}
                  </button>
                  {expandedDesc.has(s.id) && (
                    <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed border-t border-border/50 mt-1 pt-1.5">
                      {s.task.description}
                    </p>
                  )}
                </>
              )}
              {s.note && (
                <p className={`text-xs rounded px-2 py-1 mt-1 whitespace-pre-wrap leading-relaxed border ${
                  isDisabled
                    ? 'text-muted-foreground bg-muted/60 border-muted-foreground/20'
                    : 'text-amber-700 bg-amber-50 border-amber-200'
                }`}>
                  📝 {renderWithLinks(s.note)}
                </p>
              )}
              {/* Shared user note (teal) */}
              {s.userNote && (
                <p className={`text-xs rounded px-2 py-1 mt-1 whitespace-pre-wrap leading-relaxed border ${
                  isDisabled
                    ? 'text-muted-foreground bg-muted/60 border-muted-foreground/20'
                    : 'text-teal-700 bg-teal-50 border-teal-200'
                }`}>
                  🗒️ {renderWithLinks(s.userNote)}
                </p>
              )}
              {/* User note edit/add form */}
              {userNoteEditId === s.id ? (
                <div className="flex flex-col gap-1.5 mt-1.5">
                  <Textarea
                    value={userNoteInput}
                    onChange={e => setUserNoteInput(e.target.value)}
                    placeholder="Add a note…"
                    className="text-xs min-h-[4.5rem]"
                    autoFocus
                  />
                  <div className="flex items-center gap-2">
                    <DictateButton
                      disabled={updateUserNoteMutation.isPending}
                      onText={(text) =>
                        setUserNoteInput((c) =>
                          c.trim() ? `${c.trim()} ${text}` : text,
                        )
                      }
                    />
                    <Button
                      size="sm"
                      className="h-7 text-xs px-2"
                      disabled={updateUserNoteMutation.isPending}
                      onClick={() => {
                        updateUserNoteMutation.mutate(
                          { id: s.id, note: userNoteInput.trim() || null },
                          { onSuccess: () => setUserNoteEditId(null) },
                        );
                      }}
                    >
                      {updateUserNoteMutation.isPending ? 'Saving…' : 'Save'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs px-2"
                      onClick={() => setUserNoteEditId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                !isDisabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserNoteEditId(s.id);
                      setUserNoteInput(s.userNote ?? '');
                    }}
                    className="text-xs text-muted-foreground hover:text-teal-600 mt-1 inline-flex items-center gap-1"
                  >
                    <Pencil size={11} />
                    {s.userNote ? 'Edit note' : 'Add note'}
                  </button>
                )
              )}
              {isDisabled && (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground mt-1">
                  <Ban size={10} /> Disabled
                </span>
              )}
            </div>
          )}
        </div>
        {editId !== s.id && isAdmin && (
          <div className="flex items-center gap-1 shrink-0">
            {!isDisabled && (
              <>
                <button
                  type="button"
                  title={s.isImportant ? 'Remove important' : 'Mark as important'}
                  disabled={toggleImportantMutation.isPending}
                  onClick={() => toggleImportantMutation.mutate(s.id)}
                  className={`w-7 h-7 flex items-center justify-center rounded text-xs font-bold transition-colors ${
                    s.isImportant
                      ? 'text-amber-600 bg-amber-100 hover:bg-amber-200'
                      : 'text-muted-foreground hover:text-amber-600 hover:bg-amber-50'
                  }`}
                >
                  !
                </button>
                <button
                  type="button"
                  title="Edit schedule"
                  onClick={() => {
                    setEditId(s.id);
                    setEditCycleType(s.cycleType as CycleTypeLocal);
                    setEditCycle(String(s.cycle));
                    setEditCycleDay(s.cycleDay != null && s.cycleDay > 28 ? 0 : (s.cycleDay ?? 0));
                    setEditCycleNth(s.cycleNth ?? 1);
                    setEditNote(s.note ?? '');
                    setEditStartDate(s.startDate ? s.startDate.slice(0, 10) : '');
                    setEditTimeOfDay(s.timeOfDay ?? DEFAULT_TIME_OF_DAY);
                  }}
                  className="w-7 h-7 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  <Pencil size={13} />
                </button>
              </>
            )}
            {s.task.canBeDisabled && (
              <button
                type="button"
                title={isDisabled ? 'Enable schedule' : 'Disable schedule'}
                disabled={toggleMutation.isPending}
                onClick={() => toggleMutation.mutate(s.id)}
                className={`w-7 h-7 flex items-center justify-center rounded transition-colors ${
                  isDisabled
                    ? 'text-muted-foreground hover:text-green-600 hover:bg-green-50'
                    : 'text-muted-foreground hover:text-orange-600 hover:bg-orange-50'
                }`}
              >
                {isDisabled ? <Power size={13} /> : <Ban size={13} />}
              </button>
            )}
            {isCustom && (
              <button
                type="button"
                title="Delete custom schedule"
                onClick={() => setConfirmDeleteScheduleId(s.id)}
                className="w-7 h-7 flex items-center justify-center rounded text-muted-foreground hover:text-destructive hover:bg-red-50 transition-colors"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Search bar */}
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search schedules…"
        className="h-8 text-xs"
      />

      {filtered.length === 0 && (
        <p className="text-sm text-muted-foreground">No schedules match your search.</p>
      )}

      {active.length > 0 && (
        <div className="flex flex-col gap-2">
          {active.map(s => renderSchedule(s))}
        </div>
      )}

      {disabled.length > 0 && (
        <div className="flex flex-col gap-2">
          {active.length > 0 && (
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mt-1">Disabled</p>
          )}
          {disabled.map(s => renderSchedule(s))}
        </div>
      )}

      {/* Delete custom schedule confirmation */}
      <ConfirmDialog
        open={confirmDeleteScheduleId !== null}
        onOpenChange={open => { if (!open) setConfirmDeleteScheduleId(null); }}
        title="Delete Custom Schedule"
        confirmLabel="Delete"
        onConfirm={() => {
          if (confirmDeleteScheduleId !== null) {
            onDeleteSchedule(confirmDeleteScheduleId);
            setConfirmDeleteScheduleId(null);
          }
        }}
      >
        Remove this custom schedule and its open todos? This cannot be undone.
      </ConfirmDialog>
    </div>
  );
}
