import type { AiModelPrice } from '@/api/aiCosts';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ModelPriceForm } from './ModelPriceForm';

interface ModelPriceDialogProps {
  model: AiModelPrice | null;
  onClose: () => void;
}

/** Set a model's price by hand — the weekly LiteLLM check then leaves it alone. */
export function ModelPriceDialog({ model, onClose }: ModelPriceDialogProps) {
  return (
    <Dialog open={!!model} onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {model && <ModelPriceForm key={model.id} model={model} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
