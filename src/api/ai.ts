import { http } from './client';

/** Mirrors `POLISH_KINDS` in the server's `polish-reply.dto.ts`. */
export type PolishKind = 'email' | 'chat' | 'sms' | 'whatsapp';

export interface PolishReplyPayload {
  kind: PolishKind;
  // The user's rough draft (plain text).
  draft: string;
  // The whole email / whole conversation, assembled by the caller.
  context: string;
  /**
   * Ask for a reply under this many characters. Omitted unless the user ticked the
   * "keep it short" toggle — see `PolishBudget`.
   *
   * ⚠️ ADVISORY. The server puts it in the prompt and does not truncate, so the model can
   * overshoot. `PolishPanel` re-checks the preview against the same budget.
   */
  maxChars?: number;
}

// Ask the AI to polish a draft reply. Returns the polished plain text.
export function polishReply(
  token: string,
  payload: PolishReplyPayload,
): Promise<{ polished: string }> {
  return http({
    method: 'POST',
    url: '/api/ai/polish-reply',
    data: payload,
    token,
    errorMessage: 'Failed to polish reply',
  });
}

export interface AiConfig {
  /** Dictation, translation and document summaries. */
  assist: boolean;
  /** Transcribing voice notes a client sent us — its own switch. */
  transcribeInbound: boolean;
  /**
   * May the browser show live text while dictating? Its own switch too, because the
   * preview is the Web Speech API and Chrome routes that to Google — a different third
   * party from the OpenAI egress `assist` covers.
   */
  dictationLive: boolean;
}

/**
 * What the server has switched on.
 *
 * ⚠️ The UI HIDES what is off rather than letting the button 403. That is the lesson from
 * voicemail, which shipped inert with no way to turn it on: a control that fails when
 * pressed is worse than one that is absent, because the user cannot tell a broken feature
 * from one the firm has chosen not to pay for.
 */
export function fetchAiConfig(token: string): Promise<AiConfig> {
  return http({
    url: '/api/ai/config',
    token,
    errorMessage: 'Could not read the AI settings',
    serverMessage: false,
  });
}

/** The user's own voice, as text. */
export function transcribeDictation(
  token: string,
  recording: Blob,
  filename: string,
): Promise<{ text: string }> {
  const form = new FormData();
  form.append('file', recording, filename);
  // No Content-Type header: the browser sets the multipart boundary itself.
  return http({
    method: 'POST',
    url: '/api/ai/transcribe',
    data: form,
    token,
    errorMessage: 'Could not transcribe that recording',
  });
}

/** One received message, in English. */
export function translateToEnglish(
  token: string,
  text: string,
): Promise<{ translated: string }> {
  return http({
    method: 'POST',
    url: '/api/ai/translate',
    data: { text },
    token,
    errorMessage: 'Could not translate this message',
  });
}

/** Summarise one email attachment. */
export function summarizeEmailAttachment(
  token: string,
  companyId: number,
  messageId: string,
  attachmentId: string,
  file: { filename: string; size: number },
): Promise<{ summary: string }> {
  const qs = new URLSearchParams({
    filename: file.filename,
    size: String(file.size),
  });
  return http({
    method: 'POST',
    url: `/api/communications/companies/${companyId}/emails/${encodeURIComponent(
      messageId,
    )}/attachments/${encodeURIComponent(attachmentId)}/summarize?${qs}`,
    token,
    errorMessage: 'Could not summarise that attachment',
  });
}
