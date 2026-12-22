import type { ReactNode } from 'react';

interface WayCardProps {
  icon: ReactNode;
  title: string;
  hint: string;
  onClick: () => void;
}

export function WayCard({
  icon,
  title,
  hint,
  onClick,
}: WayCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start gap-1.5 rounded-xl px-4 py-3.5 text-left ring-1 ring-black/10 transition-colors hover:bg-primary/5 hover:ring-primary/40"
    >
      <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span>
      <span className="font-medium text-foreground">{title}</span>
      <span className="text-xs text-muted-foreground">{hint}</span>
    </button>
  );
}
