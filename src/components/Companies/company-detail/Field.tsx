// ─── Info field ───────────────────────────────────────────────────────────────

interface FieldProps {
  label: string;
  value?: string | null;
}

export function Field({ label, value }: FieldProps) {
  if (!value) return null;
  return (
    <div>
      <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}
