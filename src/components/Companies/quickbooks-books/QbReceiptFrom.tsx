import { useState } from 'react';
import type { QbReceipt } from '@/api/quickbooksReceipts';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SupportMessages } from '../communications/SupportMessages';

const FROM: Record<string, string> = {
  EMAIL: 'From an email',
  WHATSAPP: 'From WhatsApp',
  SMS: 'From a text message',
  CHAT: 'From a chat',
};

/** Which message a receipt came in; one of the AI support line opens from here. */
export function QbReceiptFrom({ companyId, file }: { companyId: number; file: QbReceipt['file'] }) {
  const [open, setOpen] = useState(false);
  const from = FROM[file.source];
  if (!from) return null;
  if (file.supportConversationId === null)
    return <span className="text-xs text-muted-foreground">{from}</span>;
  return (
    <>
      <Button
        variant="link"
        size="sm"
        className="h-auto self-start p-0 text-xs"
        onClick={() => setOpen(true)}
      >
        {from} of the owner
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>The owner and the AI</DialogTitle>
          </DialogHeader>
          <SupportMessages companyId={companyId} conversationId={file.supportConversationId} />
        </DialogContent>
      </Dialog>
    </>
  );
}
