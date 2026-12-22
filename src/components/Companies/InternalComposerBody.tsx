import { useCallback, useEffect, useRef, useState } from 'react';
import { Paperclip, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from './RichTextEditor';
import { UserAutocomplete } from './UserAutocomplete';
import { PolishButton } from './PolishButton';
import { PolishPanel } from './PolishPanel';
import { AttachmentChips } from './AttachmentChips';
import { UploadProgressBar } from './UploadProgressBar';
import {
  appendToDraftBody,
  escapeHtml,
  htmlToText,
  joinPolishedBody,
  mergeAttachments,
  splitSignature,
} from './message-utils';
import { DictateButton } from './DictateButton';
import { useDraftPolish } from '@/hooks/ai/useDraftPolish';
import { useUserDirectory } from '@/hooks/users/useUserDirectory';
import { useSendInternalMessage } from '@/hooks/internal/useSendInternalMessage';
import type { ComposerBodyProps } from './docked-composer-types';

const INTERNAL_POLISH_CONTEXT =
  'An internal message between colleagues at a bookkeeping firm.';

interface InternalComposerBodyProps extends ComposerBodyProps {
  /** Hands the window's drop target a way to add files to this list. */
  registerAddFiles: (fn: (incoming: File[]) => void) => void;
}

export function InternalComposerBody({
  registerAddFiles,
  onDirtyChange,
  onSendingChange,
  onSent,
}: InternalComposerBodyProps) {
  const [to, setTo] = useState<number[]>([]);
  const [cc, setCc] = useState<number[]>([]);
  const [bcc, setBcc] = useState<number[]>([]);
  const [showBcc, setShowBcc] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // One path for every way a file arrives — the paperclip, a drop, a paste — so
  // the de-duping and per-file ceiling can't diverge between them.
  const addFiles = useCallback((incoming: File[]) => {
    if (incoming.length === 0) return;
    setFiles((prev) => {
      const merged = mergeAttachments(prev, incoming);
      setAttachmentNotice(merged.notice);
      return merged.files;
    });
  }, []);
  useEffect(() => registerAddFiles(addFiles), [registerAddFiles, addFiles]);

  const { data: directory = [] } = useUserDirectory(true);
  const polish = useDraftPolish();
  const sendMutation = useSendInternalMessage();

  const bodyText = htmlToText(body);

  // No reset-on-open effect is needed the way the old dialog had one: every open
  // creates its own window, and this body is mounted from then until that window is
  // closed or sent — navigating away only hides it.
  useEffect(() => {
    onDirtyChange(
      bodyText.trim().length > 0 ||
        files.length > 0 ||
        to.length > 0 ||
        subject.trim().length > 0,
    );
  }, [bodyText, files.length, to.length, subject, onDirtyChange]);

  useEffect(() => {
    onSendingChange(sendMutation.isPending);
  }, [sendMutation.isPending, onSendingChange]);

  // See the same pair in EmailComposerBody: a send that succeeds unmounts this
  // before the effect above can clear the flag.
  useEffect(() => () => onSendingChange(false), [onSendingChange]);

  const handleSend = () => {
    setError(null);
    if (to.length === 0) {
      setError('Add at least one recipient.');
      return;
    }
    // An attachment on its own is a message — same rule as outbound email.
    if (!bodyText.trim() && files.length === 0) {
      setError('Write a message or attach a file before sending.');
      return;
    }
    sendMutation.mutate(
      {
        to,
        cc,
        bcc,
        subject: subject.trim() || '(no subject)',
        body: bodyText,
        bodyHtml: body,
        files,
      },
      {
        onSuccess: onSent,
        onError: (e: unknown) =>
          setError((e as Error)?.message ?? 'Failed to send message'),
      },
    );
  };

  return (
    <>
      <div className="flex shrink-0 flex-col gap-2">
        <div className="flex flex-col gap-1">
          <Label className="text-xs">To</Label>
          <UserAutocomplete
            value={to}
            onChange={setTo}
            users={directory}
            placeholder="Start typing a name…"
          />
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Cc</Label>
            {!showBcc && (
              <button
                type="button"
                onClick={() => setShowBcc(true)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Bcc
              </button>
            )}
          </div>
          <UserAutocomplete
            value={cc}
            onChange={setCc}
            users={directory}
            placeholder="Optional"
          />
        </div>
        {showBcc && (
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Bcc</Label>
            <UserAutocomplete
              value={bcc}
              onChange={setBcc}
              users={directory}
              placeholder="Hidden from other recipients"
            />
          </div>
        )}
        <Input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject"
        />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
        <RichTextEditor
          html={body}
          onChange={setBody}
          placeholder="Write your message…"
          minHeight={160}
        />
        {/* See the email body above for why this isn't `AttachRow`. */}
        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(Array.from(e.target.files ?? []));
            e.target.value = '';
          }}
        />
        {attachmentNotice && (
          <p className="text-xs text-amber-600">{attachmentNotice}</p>
        )}
        {/* Internal attachments are stored by us at any size, never off-loaded to
            Drive, so `null` suppresses the "sent as … link" badge. */}
        <AttachmentChips files={files} setFiles={setFiles} cloudLabel={null} />
        <UploadProgressBar progress={sendMutation.uploadProgress} />
        <PolishPanel
          polish={polish}
          context={INTERNAL_POLISH_CONTEXT}
          onAccept={(polished) => {
            // Internal messages carry no signature today, so `sig` is always ''.
            // Kept in the same shape as the email composer above so the two can't
            // drift if one ever gains a signature or a quoted tail.
            const { sig } = splitSignature(body);
            setBody(joinPolishedBody(polished, sig));
          }}
        />
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => fileRef.current?.click()}
        >
          <Paperclip size={14} /> Attach
        </Button>
        <PolishButton
          polish={polish}
          draftPlain={bodyText}
          context={INTERNAL_POLISH_CONTEXT}
        />
        {/* An internal message structurally cannot carry a signature, so the helper is a
            plain append here — used anyway so every composer inserts the same way. */}
        <DictateButton
          disabled={sendMutation.isPending}
          onText={(text: string) =>
            setBody((b) => appendToDraftBody(b, `<div>${escapeHtml(text)}</div>`))
          }
        />
        <Button
          size="sm"
          className="ml-auto gap-1 bg-teal-600 text-white hover:bg-teal-700"
          disabled={
            sendMutation.isPending ||
            to.length === 0 ||
            (!bodyText.trim() && files.length === 0)
          }
          onClick={handleSend}
        >
          <Send size={14} />
          {sendMutation.isPending ? 'Sending…' : 'Send'}
        </Button>
      </div>
    </>
  );
}
