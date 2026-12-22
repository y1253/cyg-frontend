import { Archive, RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ArchiveBannerProps {
  /** `company.deletedAt` — when the company was archived. */
  deletedAt: string;
  isAdmin: boolean;
  restorePending: boolean;
  onRestore: () => void;
  onDeletePermanently: () => void;
}

// ─── Archive banner ───────────────────────────────────────────────────────────

export function ArchiveBanner({
  deletedAt,
  isAdmin,
  restorePending,
  onRestore,
  onDeletePermanently,
}: ArchiveBannerProps) {
  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 sm:px-6 flex items-center gap-3">
      <Archive size={15} className="text-amber-600 shrink-0" />
      <p className="text-sm text-amber-800 flex-1">
        This company was archived on{' '}
        <span className="font-medium">
          {new Date(deletedAt).toLocaleDateString(undefined, {
            month: 'long', day: 'numeric', year: 'numeric',
          })}
        </span>
        . It is hidden from the main list.
      </p>
      {isAdmin && (
        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1.5 border-green-300 text-green-700 hover:bg-green-50"
            disabled={restorePending}
            onClick={onRestore}
          >
            <RefreshCw size={12} /> Restore
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1.5 border-red-300 text-destructive hover:bg-red-50"
            onClick={onDeletePermanently}
          >
            <Trash2 size={12} /> Delete Permanently
          </Button>
        </div>
      )}
    </div>
  );
}
