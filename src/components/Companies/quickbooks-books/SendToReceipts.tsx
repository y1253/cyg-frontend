import { Check, Loader2, Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ChannelFileSource } from '@/api/companyFiles';
import { useAuth } from '@/context/AuthContext';
import { useQuickBooksStatus } from '@/hooks/quickbooks/useQuickBooksStatus';
import { useSendToQbReceipts } from '@/hooks/quickbooks-books/useSendToQbReceipts';
import { canManage } from '@/lib/roles';
import { cn } from '@/lib/utils';

const READABLE = /^(image\/(jpe?g|png|webp|gif)|application\/(x-)?pdf)\b/i;
const NAMED = /\.(jpe?g|png|webp|gif|pdf)$/i;

/**
 * Request #70: a picture or PDF of a conversation, sent to the company's receipts. Nothing for
 * other files, for staff who may not change the books, or while the company has none.
 */
export function SendToReceipts({
  companyId,
  source,
  mimeType,
  filename = '',
  iconOnly,
  className,
}: {
  companyId: number;
  source: ChannelFileSource;
  mimeType: string;
  filename?: string;
  iconOnly?: boolean;
  className?: string;
}) {
  const { user } = useAuth();
  const on = !!useQuickBooksStatus(companyId).data?.transferOn;
  const send = useSendToQbReceipts(companyId);
  if (!on || !canManage(user) || !(READABLE.test(mimeType) || NAMED.test(filename))) return null;
  const label = send.isSuccess ? 'In receipts' : 'Send to receipts';
  return (
    <span className={cn('inline-flex flex-col items-start gap-0.5', className)}>
      <Button
        type="button"
        size={iconOnly ? 'icon' : 'sm'}
        variant="ghost"
        title={label}
        aria-label={label}
        disabled={send.isPending || send.isSuccess}
        onClick={(e) => {
          e.stopPropagation();
          send.mutate(source);
        }}
      >
        {send.isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : send.isSuccess ? (
          <Check className="size-4" />
        ) : (
          <Receipt className="size-4" />
        )}
        {!iconOnly && label}
      </Button>
      {send.isError && (
        <span className="max-w-xs text-xs whitespace-normal text-destructive">
          {(send.error as Error).message}
        </span>
      )}
    </span>
  );
}
