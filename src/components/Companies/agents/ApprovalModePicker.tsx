import { APPROVAL_MODES, type ApprovalMode } from '@/api/agents';
import { OptionCards } from './OptionCards';

/** The approval mode, as cards with a sentence each — staff pick one at a glance. */
export function ApprovalModePicker({
  value,
  onChange,
}: {
  value: ApprovalMode;
  onChange: (mode: ApprovalMode) => void;
}) {
  return (
    <OptionCards
      options={APPROVAL_MODES}
      value={value}
      onChange={onChange}
      label="Approval mode"
    />
  );
}
