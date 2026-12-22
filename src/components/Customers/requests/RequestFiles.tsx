import { Paperclip } from 'lucide-react';
import { requestFileUrl, type FeatureRequest } from '@/api/featureRequests';
import { useAuth } from '@/context/AuthContext';
import { formatBytes } from '@/components/Companies/message-utils';
import { askerName } from './feature-request-utils';

interface RequestFilesProps {
  request: FeatureRequest;
}

/**
 * 2026-12-13: the files customers attached to their ask (documents, pictures …), each opened in a
 * new tab. With several people on a request the chip says whose file it is.
 */
export function RequestFiles({ request: r }: RequestFilesProps) {
  const { token } = useAuth();
  const files = r.customers.flatMap((c) => c.attachments.map((a) => ({ ...a, from: askerName(c) })));
  if (!files.length || !token) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {files.map((f) => (
        <a
          key={f.id}
          href={requestFileUrl(token, f.id)}
          target="_blank"
          rel="noreferrer"
          title={`${f.filename} · ${formatBytes(f.sizeBytes)} · from ${f.from}`}
          className="inline-flex max-w-64 items-center gap-1 rounded-md border bg-slate-50 px-2 py-0.5 text-xs hover:bg-slate-100"
        >
          <Paperclip className="size-3 shrink-0 text-muted-foreground" />
          <span className="truncate">{f.filename}</span>
          <span className="shrink-0 text-muted-foreground">{formatBytes(f.sizeBytes)}</span>
          {r.people > 1 && <span className="shrink-0 text-muted-foreground">· {f.from}</span>}
        </a>
      ))}
    </div>
  );
}
