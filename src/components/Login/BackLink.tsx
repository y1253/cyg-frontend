import { ArrowLeft } from 'lucide-react';

interface BackLinkProps {
  onClick: () => void;
}

export function BackLink({ onClick }: BackLinkProps) {
  return (
    <button className="back-link" onClick={onClick}>
      <ArrowLeft size={14} /> Back
    </button>
  );
}
