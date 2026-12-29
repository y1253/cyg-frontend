import { useState } from 'react';
import { MessageSquare, Trash2 } from 'lucide-react';
import type { FeatureRequest } from '@/api/featureRequests';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/context/AuthContext';
import { useRequestComment } from '@/hooks/feature-requests/useRequestComment';
import { fmtDateTime } from '@/components/Customers/customer-format';

interface RequestCommentsProps {
  request: FeatureRequest;
}

/**
 * step8 (2026-12-20, request #36): the team's comments on a request. Each new one is sent to
 * everyone who asked — customers by text / email, staff by an internal message — with a link
 * that opens the request.
 */
export function RequestComments({ request: r }: RequestCommentsProps) {
  const { user } = useAuth();
  const comment = useRequestComment();
  const [text, setText] = useState('');
  const send = () => {
    const clean = text.trim();
    if (!clean) return;
    comment.mutate({ id: r.id, text: clean }, { onSuccess: () => setText('') });
  };
  return (
    <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/40 px-3 py-2">
      <p className="flex items-center gap-1.5 text-xs font-medium text-indigo-800">
        <MessageSquare className="size-3.5" />
        Message everyone who asked{r.comments.length > 0 && ` (${r.comments.length})`}
      </p>
      {r.comments.length > 0 && (
        <ul className="mt-1.5 flex flex-col gap-1.5">
          {r.comments.map((c) => (
            <li key={c.id} className="group flex items-start gap-2 text-xs">
              <div className="min-w-0 flex-1">
                <span className="font-medium text-foreground">{c.author.name}</span>
                <span className="text-muted-foreground"> · {fmtDateTime(c.createdAt)}</span>
                <p className="whitespace-pre-line text-foreground">{c.text}</p>
              </div>
              {user?.id === c.author.id && (
                <button
                  type="button"
                  title="Remove this comment"
                  onClick={() => comment.mutate({ id: r.id, removeId: c.id })}
                  className="shrink-0 rounded p-1 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write to everyone who asked — each is told, with a link to this request"
          rows={2}
          maxLength={4000}
          className="min-h-9 flex-1 bg-white"
        />
        <Button onClick={send} disabled={!text.trim() || comment.isPending} className="shrink-0">
          {comment.isPending ? 'Sending…' : 'Comment'}
        </Button>
      </div>
      {comment.isError && <p className="mt-1.5 text-xs text-destructive">{comment.error.message}</p>}
    </div>
  );
}
