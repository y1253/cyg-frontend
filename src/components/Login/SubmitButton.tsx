import type { ReactNode } from 'react';
import { Spinner } from './Spinner';

interface SubmitButtonProps {
  children: ReactNode;
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
}

export function SubmitButton({
  children,
  loading = false,
  loadingLabel,
  disabled,
}: SubmitButtonProps) {
  return (
    <button type="submit" className="cyg-btn" disabled={disabled ?? loading}>
      {loading ? <><Spinner /> {loadingLabel}</> : children}
    </button>
  );
}
