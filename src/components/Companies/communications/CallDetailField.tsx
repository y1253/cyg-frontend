interface CallDetailFieldProps {
  label: string;
  value: string;
}

/** One label / value pair in a call card's details grid (company and internal calls). */
export function CallDetailField({ label, value }: CallDetailFieldProps) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value || '—'}</dd>
    </div>
  );
}
