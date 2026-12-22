interface EmptyProps {
  children: React.ReactNode;
}

export function Empty({ children }: EmptyProps) {
  return (
    <p className="rounded-xl border border-dashed border-indigo-200 bg-white/60 px-4 py-5 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}
