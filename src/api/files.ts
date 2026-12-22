import { httpBlob } from './client';

/**
 * Downloads a file the API serves at a self-authorising URL (the token rides in the query
 * string — `emailAttachmentUrl`, `internalAttachmentUrl` …) and wraps it as a `File`, ready
 * to attach to a new message. Used where a forward / reopened draft carries the original
 * attachments over.
 *
 * `anonymous`: the URL already carries its own token, so no Authorization header is sent
 * and a 401 here never signs the device out (the old plain `fetch` did not either).
 */
export async function fetchUrlAsFile(
  url: string,
  filename: string,
  mimeType: string,
): Promise<File> {
  const blob = await httpBlob({ url, anonymous: true, errorMessage: 'Failed to fetch attachment' });
  return new File([blob], filename, { type: mimeType });
}
