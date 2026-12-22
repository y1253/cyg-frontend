import type { FeatureType } from '@/api/featureRequests';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ReportForm } from './ReportForm';

interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Preset from the menu; they can switch it. */
  type: FeatureType;
}

/**
 * 2026-12-13: report a bug or suggest a feature from the staff app — the customer site's
 * dialog. Two ways: DESCRIBE it (typed, with files), or RECORD the screen — this tab, the
 * mouse and their voice from the browser's microphone (the internal app has no phone line, so
 * there is no voice choice); the request is written up when it stops.
 */
export function ReportDialog({
  open,
  onOpenChange,
  type,
}: ReportDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {open && <ReportForm initialType={type} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
