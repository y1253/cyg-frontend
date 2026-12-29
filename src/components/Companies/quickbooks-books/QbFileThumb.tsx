import { useEffect, useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import { resolveKind } from '@/components/Companies/attachment-kind';
import type { QbNameFile } from '@/api/quickbooksReceipts';
import { useQbFileUrl } from '@/hooks/quickbooks-books/useQbFileUrl';
import { cn } from '@/lib/utils';

function Picture({ companyId, file }: { companyId: number; file: QbNameFile }) {
  const { url } = useQbFileUrl(companyId, file, file.transaction.id);
  return url ? <img src={url} alt="" className="size-full object-cover" /> : null;
}

/** One file in the strip; its picture is only loaded once it scrolls near. */
export function QbFileThumb({
  companyId,
  file,
  current,
  onPick,
}: {
  companyId: number;
  file: QbNameFile;
  current: boolean;
  onPick: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        seen.disconnect();
      },
      { rootMargin: '100px' },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    if (current) ref.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [current]);
  const image = resolveKind(file.mimeType ?? '', file.filename) === 'image';
  return (
    <button
      ref={ref}
      type="button"
      title={file.filename}
      aria-label={file.filename}
      aria-current={current}
      className={cn(
        'flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted text-muted-foreground',
        current && 'ring-2 ring-teal-500',
      )}
      onClick={onPick}
    >
      {image && near ? <Picture companyId={companyId} file={file} /> : <FileText className="size-5" />}
    </button>
  );
}
