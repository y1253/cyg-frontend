import type { ReactNode } from 'react';
import { TEXT_LABEL } from './loginTheme';

interface FieldProps {
  label: string;
  children: ReactNode;
}

export function Field({ label, children }: FieldProps) {
  return (
    <div>
      <label style={{
        display: 'block', color: TEXT_LABEL, fontSize: 11, fontWeight: 500,
        letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 9,
      }}>
        {label}
      </label>
      {children}
    </div>
  );
}
