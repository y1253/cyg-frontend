import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTasks } from '@/hooks/tasks/useTasks';
import { useDeleteTask } from '@/hooks/tasks/useDeleteTask';
import { useUpdateTask } from '@/hooks/tasks/useUpdateTask';
import { TaskDialog } from './TaskDialog';
import type { AppTask } from '@/api/tasks';
import { TaskRow } from './TaskRow';

export function TasksPage() {
  const { data: tasks = [], isLoading } = useTasks();
  const deleteMutation = useDeleteTask();
  const updateMutation = useUpdateTask();

  const [createOpen, setCreateOpen] = useState(false);
  const [editTask, setEditTask] = useState<AppTask | null>(null);
  const [deleteTask, setDeleteTask] = useState<AppTask | null>(null);

  const [search, setSearch] = useState('');

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter(t => {
      const matchesTitle = t.title.toLowerCase().includes(q);
      const matchesDesc = t.description?.toLowerCase().includes(q) ?? false;
      return matchesTitle || matchesDesc;
    });
  }, [tasks, search]);

  const isFiltered = search.trim() !== '';

  function handleDeleteConfirm() {
    if (!deleteTask) return;
    deleteMutation.mutate(deleteTask.id, {
      onSuccess: () => setDeleteTask(null),
    });
  }

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 sm:mb-6">
        <div>
          <h2 className="text-xl font-semibold sm:text-2xl">Tasks</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage task templates and assign them to companies.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-1.5">
          <Plus size={16} />
          New Task
        </Button>
      </div>

      {/* Search */}
      {!isLoading && tasks.length > 0 && (
        <div className="relative mb-4">
          <Search size={15} className="absolute left-2.5 top-2.5 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Search tasks…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : filteredTasks.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {isFiltered ? 'No tasks match your search.' : 'No tasks yet. Create one to get started.'}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {filteredTasks.map(task => (
            <TaskRow
              key={task.id}
              task={task}
              onEdit={() => setEditTask(task)}
              onDelete={() => setDeleteTask(task)}
              onToggleImportant={() =>
                updateMutation.mutate({ id: task.id, data: { isImportant: !task.isImportant } })
              }
              onToggleCanBeDisabled={() =>
                updateMutation.mutate({ id: task.id, data: { canBeDisabled: !task.canBeDisabled } })
              }
              onToggleSnoozable={() =>
                updateMutation.mutate({ id: task.id, data: { isSnoozable: !task.isSnoozable } })
              }
              onSetOrderNumber={(n, onError) =>
                updateMutation.mutate(
                  { id: task.id, data: { orderNumber: n } },
                  { onError: (e: unknown) => onError(e instanceof Error ? e.message : 'That order number is already taken') },
                )
              }
            />
          ))}
        </div>
      )}

      {/* Create dialog */}
      <TaskDialog open={createOpen} onOpenChange={setCreateOpen} />

      {/* Edit dialog */}
      <TaskDialog
        open={!!editTask}
        onOpenChange={open => { if (!open) setEditTask(null); }}
        task={editTask}
      />

      {/* Delete confirmation */}
      <Dialog open={!!deleteTask} onOpenChange={open => { if (!open) setDeleteTask(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Task</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Delete <span className="font-medium text-foreground">{deleteTask?.title}</span>?
            All todos and schedules for this task will be permanently removed.
          </p>
          {deleteMutation.isError && (
            <p className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">
              {deleteMutation.error instanceof Error
                ? deleteMutation.error.message
                : 'Something went wrong'}
            </p>
          )}
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteTask(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={handleDeleteConfirm}
            >
              {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
