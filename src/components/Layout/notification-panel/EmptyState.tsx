import { Loader2, type LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  isLoading: boolean;
  Icon: LucideIcon;
  title: string;
  body: string;
}

export function EmptyState({
  isLoading,
  Icon,
  title,
  body,
}: EmptyStateProps) {
  // A spinner only when there is nothing to show. Replacing a painted list with one on
  // every background refetch would make the panel flicker once a minute.
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 size={14} className="animate-spin" />
        Checking your inbox…
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-2 p-8 text-center">
      <Icon size={20} className="text-muted-foreground" />
      <span className="text-sm font-medium">{title}</span>
      <span className="text-xs text-muted-foreground">{body}</span>
    </div>
  );
}
