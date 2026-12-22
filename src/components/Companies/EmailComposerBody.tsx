import { useCallback, useEffect, useRef, useState } from 'react';
import { Paperclip, Send, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from './RichTextEditor';
import { RecipientAutocomplete } from './RecipientAutocomplete';
import { PolishButton } from './PolishButton';
import { PolishPanel } from './PolishPanel';
import { AttachmentChips } from './AttachmentChips';
import { UploadProgressBar } from './UploadProgressBar';
import {
  SIGNATURE_LEAD,
  appendToDraftBody,
  escapeHtml,
  htmlToText,
  joinPolishedBody,
  mergeAttachments,
  splitSignature,
  wrapBodyFont,
} from './message-utils';
import { DictateButton } from './DictateButton';
import { useDraftPolish } from '@/hooks/ai/useDraftPolish';
import { useGmailContacts } from '@/hooks/gmail/useGmailContacts';
import { useSendEmail } from '@/hooks/gmail/useSendEmail';
import { useProviderDraft } from '@/hooks/gmail/useProviderDraft';
import { useAuth } from '@/context/AuthContext';
import { emailAttachmentUrl } from '@/api/gmail';
import type { OpenDraftSeed } from '@/context/ComposerContext';
import { fetchUrlAsFile } from '@/api/files';
import { DraftStatusLine } from './DraftStatusLine';
import type { ComposerBodyProps } from './docked-composer-types';

interface EmailComposerBodyProps extends ComposerBodyProps {
  companyId: number;
  cloudLabel: string;
  signatureHtml?: string;
  /** Set when this window was opened from an existing draft in the Drafts folder. */
  openDraft?: OpenDraftSeed;
  /** Hands the window's drop target a way to add files to this list. */
  registerAddFiles: (fn: (incoming: File[]) => void) => void;
  /** Lets the window's Discard button delete the saved draft from the mailbox. */
  registerDiscard: (fn: () => void) => void;
  /** Lets the window's × write anything outstanding before the body unmounts. */
  registerPark: (fn: () => void) => void;
  /** Opens the window's delete confirmation. */
  onRequestDiscard: () => void;
}

/** "a@b.com, c@d.com" -> ['a@b.com', 'c@d.com']; absent -> []. */
function splitAddrs(list: string | undefined): string[] {
  return (list ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function EmailComposerBody({
  companyId,
  cloudLabel,
  signatureHtml,
  openDraft,
  registerAddFiles,
  registerDiscard,
  registerPark,
  onRequestDiscard,
  onDirtyChange,
  onSendingChange,
  onSent,
}: EmailComposerBodyProps) {
  const { token } = useAuth();

  // A composer opened from the Drafts folder starts with that draft's content;
  // a fresh Compose starts empty. Lazy initialisers, so re-renders never reset the
  // user's typing back to the seed.
  const [to, setTo] = useState<string[]>(() => splitAddrs(openDraft?.to));
  const [cc, setCc] = useState<string[]>(() => splitAddrs(openDraft?.cc));
  const [bcc, setBcc] = useState<string[]>(() => splitAddrs(openDraft?.bcc));
  // Bcc is hidden until asked for, like Gmail — it's the rare case, and an always
  // visible third row costs height in a small docked window.
  const [showBcc, setShowBcc] = useState(() => splitAddrs(openDraft?.bcc).length > 0);
  const [subject, setSubject] = useState(openDraft?.subject ?? '');
  const [body, setBody] = useState(() => {
    // A reopened draft already contains whatever signature it was saved with —
    // seeding another one would append a second copy on every open.
    if (openDraft) return openDraft.bodyHtml || '';
    return signatureHtml ? `${SIGNATURE_LEAD}${signatureHtml}` : '';
  });
  const [files, setFiles] = useState<File[]>([]);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  /**
   * A reopened draft's attachments live on the provider. Download them back into
   * `File` objects so everything downstream — the chips, the Drive/OneDrive spill
   * badge, the send — keeps working on the single model it always had.
   *
   * The same move `useForwardDraft` makes when it re-attaches a forwarded message's
   * files, and for the same reason: one `File[]` is far easier to be right about than
   * a local/remote union threaded through every composer.
   */
  const hydratedRef = useRef(false);
  useEffect(() => {
    const seed = openDraft;
    if (!seed || hydratedRef.current) return;
    const wanted = (seed.attachments ?? []).filter((a) => !a.isInline);
    if (!seed.messageId || wanted.length === 0 || !token) {
      hydratedRef.current = true;
      return;
    }
    hydratedRef.current = true;
    let cancelled = false;
    void (async () => {
      try {
        const fetched = await Promise.all(
          wanted.map(async (att) => {
            return fetchUrlAsFile(
              emailAttachmentUrl(
                token,
                companyId,
                seed.messageId as string,
                att,
                'attachment',
              ),
              att.filename || 'attachment',
              att.mimeType,
            );
          }),
        );
        if (cancelled) return;
        // Merge rather than replace: the user can attach something while these are
        // still downloading, and it must not be thrown away.
        setFiles((prev) => {
          const have = new Set(prev.map((f) => `${f.name}:${f.size}`));
          return [...fetched.filter((f) => !have.has(`${f.name}:${f.size}`)), ...prev];
        });
      } catch {
        if (!cancelled) {
          setAttachmentNotice(
            "Couldn't load this draft's attachments — they're still on the draft, but you'll need to reopen it to send them.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [openDraft, companyId, token]);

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

  // Its OWN send mutation and polish state. CommunicationsTab shares one of each
  // across compose/reply/forward on the assumption that only one is ever open —
  // an assumption this window breaks, so a docked compose would otherwise show the
  // inline reply's upload bar, error and polished text.
  const sendMutation = useSendEmail(companyId);
  const polish = useDraftPolish();
  const { data: contacts } = useGmailContacts(companyId, true);

  const bodyText = htmlToText(body);
  // The seeded signature is not the user's own writing, so it doesn't count.
  const draftPlain = htmlToText(splitSignature(body).body);

  const dirty =
    draftPlain.trim().length > 0 ||
    files.length > 0 ||
    to.length > 0 ||
    subject.trim().length > 0;

  // The message is kept in the mailbox's own Drafts folder, so it survives a reload,
  // a crash, and an accidental tab close — and shows up in the user's real mail
  // client. Attachments are NOT part of the snapshot: they are still `File` objects
  // held here until the send.
  const providerDraft = useProviderDraft({
    companyId,
    dirty,
    initialDraftId: openDraft?.draftId ?? null,
    // A composer that was never opened from a draft has no provider-side
    // attachments, and one that was knows exactly what it found.
    initialHasAttachments: openDraft ? openDraft.attachments.length > 0 : false,
    files,
    snapshot: {
      to: to.join(', '),
      cc: cc.join(', '),
      bcc: bcc.join(', '),
      subject,
      body: bodyText,
      bodyHtml: wrapBodyFont(body),
    },
  });

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  // Discarding must remove the draft from the MAILBOX, not just close the window —
  // otherwise "Discard" leaves the message sitting in the user's Drafts folder, which
  // is precisely what they just said they didn't want.
  const { discard: discardProviderDraft } = providerDraft;
  useEffect(() => {
    registerDiscard(() => void discardProviderDraft());
  }, [registerDiscard, discardProviderDraft]);

  const { park: parkProviderDraft } = providerDraft;
  useEffect(() => {
    registerPark(() => void parkProviderDraft());
  }, [registerPark, parkProviderDraft]);

  useEffect(() => {
    onSendingChange(sendMutation.isPending);
  }, [sendMutation.isPending, onSendingChange]);

  // A successful send unmounts this body from inside `onSuccess`, before the effect
  // above ever sees `isPending` go false — without this the flag would stay stuck on
  // and close-on-navigate would never fire again.
  useEffect(() => () => onSendingChange(false), [onSendingChange]);

  const polishContext =
    `Subject: ${subject || '(no subject)'}\n` +
    `To: ${to.join(', ') || '(unspecified)'}\n\n(New email — no prior conversation.)`;

  const handleSend = () => {
    if (to.length === 0) return;
    // Deliberately the ordinary send route, not sendDraft: the message may carry
    // attachments that only exist here as `File` objects, and that route is the one
    // that stages them, spills the oversized ones to Drive/OneDrive and reports
    // upload progress. The saved draft is deleted once the send lands, so the user
    // is never left with a copy of a message they already sent.
    sendMutation.mutate(
      {
        to: to.join(', '),
        subject,
        body: bodyText,
        bodyHtml: wrapBodyFont(body),
        cc: cc.length ? cc.join(', ') : undefined,
        bcc: bcc.length ? bcc.join(', ') : undefined,
        files,
      },
      {
        onSuccess: () => {
          void providerDraft.discard();
          onSent();
        },
      },
    );
  };

  return (
    <>
      {/* Recipients sit OUTSIDE the scroll area so their autocomplete dropdowns can
          overlay the message below instead of being clipped by it. */}
      <div className="flex shrink-0 flex-col gap-2">
        <div className="flex flex-col gap-1">
          <Label className="text-xs">To</Label>
          <RecipientAutocomplete
            value={to}
            onChange={setTo}
            contacts={contacts ?? []}
            placeholder="recipient@example.com"
          />
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <Label className="text-xs">CC</Label>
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
          <RecipientAutocomplete
            value={cc}
            onChange={setCc}
            contacts={contacts ?? []}
            placeholder="Optional"
          />
        </div>
        {showBcc && (
          <div className="flex flex-col gap-1">
            <Label className="text-xs">BCC</Label>
            <RecipientAutocomplete
              value={bcc}
              onChange={setBcc}
              contacts={contacts ?? []}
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
        {/* Not `AttachRow`: that renders its own Attach button above the chips,
            and this window docks the trigger in the footer beside Send instead. */}
        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(Array.from(e.target.files ?? []));
            // Clear so picking the same file twice still fires onChange.
            e.target.value = '';
          }}
        />
        {attachmentNotice && (
          <p className="text-xs text-amber-600">{attachmentNotice}</p>
        )}
        <AttachmentChips files={files} setFiles={setFiles} cloudLabel={cloudLabel} />
        <UploadProgressBar progress={sendMutation.uploadProgress} />
        {sendMutation.isError && (
          <p className="text-xs text-destructive">
            {(sendMutation.error as Error)?.message ?? 'Failed to send'}
          </p>
        )}
        <PolishPanel
          polish={polish}
          context={polishContext}
          onAccept={(polished) => {
            // Re-attach the original (unpolished) signature after the polished
            // text — it was split off before the draft went to the model, and the
            // server no longer appends one, so dropping it here sends a bare mail.
            const { sig } = splitSignature(body);
            setBody(joinPolishedBody(polished, sig));
          }}
        />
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
          draftPlain={draftPlain}
          context={polishContext}
        />
        {/* ⚠️ Above the signature, via `appendToDraftBody` — a NEW email is seeded with
            one, and reopening a saved Draft can bring a quoted block back with it. */}
        <DictateButton
          disabled={sendMutation.isPending}
          onText={(text: string) =>
            setBody((b) => appendToDraftBody(b, `<div>${escapeHtml(text)}</div>`))
          }
        />
        {/* The ONLY control that deletes a draft from the mailbox. Hidden until there
            is something to delete, so a brand-new empty composer isn't offering it. */}
        {(providerDraft.draftId || dirty) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1 text-muted-foreground hover:text-destructive"
            title="Delete draft"
            onClick={onRequestDiscard}
          >
            <Trash2 size={14} />
          </Button>
        )}
        <DraftStatusLine
          status={providerDraft.status}
          lastSavedAt={providerDraft.lastSavedAt}
        />
        <Button
          size="sm"
          className="ml-auto gap-1 bg-teal-600 text-white hover:bg-teal-700"
          disabled={
            sendMutation.isPending || to.length === 0 || (!bodyText && files.length === 0)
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
