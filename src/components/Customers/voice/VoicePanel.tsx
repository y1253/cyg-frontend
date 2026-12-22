import { Loader2 } from 'lucide-react';
import { useCustomerVoice } from '@/hooks/intake/useCustomerVoice';
import { VoiceForm } from './VoiceForm';

/**
 * ADMIN (step12): the customer site's AI phone. On = a customer who calls a receipt number
 * from the phone on their account talks to the same AI assistant they text, and scheduled
 * messages can call customers who prefer a phone call. The voice, the language calls start
 * in, the first words and the longest call are set here; the customer API reads them on
 * every call.
 */
export function VoicePanel() {
  const voice = useCustomerVoice();
  if (voice.isLoading) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 size={15} className="animate-spin" /> Loading…
      </p>
    );
  }
  if (voice.isError || !voice.data) {
    return <p className="text-sm text-destructive">{voice.error?.message ?? 'Could not load the AI phone settings.'}</p>;
  }
  return <VoiceForm key={voice.data.updatedAt} v={voice.data} />;
}
