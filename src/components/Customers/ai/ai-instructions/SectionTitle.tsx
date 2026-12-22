interface SectionTitleProps {
  children: React.ReactNode;
  count?: number;
}

export function SectionTitle({ children, count }: SectionTitleProps) {
  return (
    <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
      {count !== undefined && (
        <span className="rounded-full bg-indigo-100 px-1.5 text-[11px] text-indigo-800">{count}</span>
      )}
    </h3>
  );
}
