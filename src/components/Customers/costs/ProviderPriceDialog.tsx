import type { CommProvider } from '@/api/commCosts';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ProviderPriceForm } from './ProviderPriceForm';

interface ProviderPriceDialogProps {
  provider: CommProvider | null;
  onClose: () => void;
}

/** Set a provider's prices (and pricing pages) by hand — the weekly check then leaves them alone. */
export function ProviderPriceDialog({ provider, onClose }: ProviderPriceDialogProps) {
  return (
    <Dialog open={!!provider} onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        {provider && <ProviderPriceForm key={provider.id} provider={provider} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
