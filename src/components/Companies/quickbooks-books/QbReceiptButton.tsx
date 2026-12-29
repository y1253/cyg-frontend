import { useState } from 'react';
import { Paperclip } from 'lucide-react';
import { useQbStatus } from '@/hooks/quickbooks-books/useQbStatus';
import { QbReceiptsDialog } from './QbReceiptsDialog';

/**
 * Request #70 (2026-12-29): beside the bug button on every tab of a company with its own
 * QuickBooks books. Its badge is the receipts that wait for staff.
 */
export function QbReceiptButton({ companyId }: { companyId: number }) {
  const [open, setOpen] = useState(false);
  const waiting = useQbStatus(companyId).data?.receipts ?? 0;
  return (
    <>
      <button
        type="button"
        aria-label="Receipts of this company"
        title="Receipts of this company"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 left-[72px] z-30 flex size-11 items-center justify-center rounded-full bg-white text-foreground shadow-lg ring-1 ring-black/10 transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:bottom-12 md:left-[144px] lg:left-[280px]"
      >
        <Paperclip className="size-5" />
        {waiting > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-[11px] leading-5 font-semibold text-white tabular-nums ring-2 ring-white">
            {waiting > 99 ? '99+' : waiting}
          </span>
        )}
      </button>
      {open && <QbReceiptsDialog companyId={companyId} onClose={() => setOpen(false)} />}
    </>
  );
}
