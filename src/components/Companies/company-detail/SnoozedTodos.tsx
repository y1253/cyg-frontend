import { ChevronDown, ChevronUp } from 'lucide-react';
import type { TodoItem } from '@/api/companies';
import { formatDate } from './company-detail-utils';

interface SnoozedTodosProps {
  todos: TodoItem[];
  expanded: boolean;
  onToggleExpanded: () => void;
  onUnsnooze: (todoId: number) => void;
}

// ─── Snoozed todos (collapsible, bottom of the Tasks tab) ─────────────────────

export function SnoozedTodos({ todos, expanded, onToggleExpanded, onUnsnooze }: SnoozedTodosProps) {
  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={onToggleExpanded}
        className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 font-medium px-1 py-0.5"
      >
        {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        {todos.length} snoozed
      </button>
      {expanded && (
        <div className="flex flex-col gap-2 mt-2">
          {todos.map(todo => {
            const until = todo.snoozedUntil ? formatDate(todo.snoozedUntil) : null;
            return (
              <div key={todo.id} className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-600">{todo.task.title}</p>
                  {until && (
                    <p className="text-xs text-slate-400 mt-0.5">Snoozed until {until}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onUnsnooze(todo.id)}
                  className="shrink-0 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-200 px-2 py-1 rounded transition-colors"
                >
                  Unsnooze
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
