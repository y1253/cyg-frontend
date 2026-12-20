import { fetchWithAuth } from './client';
import type { FeatureStatus, FeatureType } from './featureRequests';

/** Not finished yet — the bug button's badge counts these. */
export const INCOMPLETE: readonly FeatureStatus[] = ['OPEN', 'VIEWED', 'PLANNED'];

/** One of their files on a request. */
export interface StaffRequestFile {
  id: number;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

/** One of their own video pieces of a request (a screen recording). */
export interface StaffRequestVideo {
  id: number;
  status: 'PROCESSING' | 'DONE' | 'FAILED';
}

/**
 * 2026-12-13: a bug or suggestion this staff member reported (the bug button), as shown on
 * their Building together page. A request may be shared with customers and colleagues who
 * asked the same; `request` is THEIR words.
 */
export interface StaffRequest {
  id: number;
  summary: string;
  request: string;
  status: FeatureStatus;
  type: FeatureType;
  /** The team's note on it. */
  staffNote: string | null;
  /** step8 (2026-12-20, request #36): the team's comments, oldest first. */
  comments: { id: number; text: string; createdAt: string; author: string }[];
  /** FORM (typed) | RECORD (a screen recording). */
  channel: string;
  createdAt: string;
  updatedAt: string;
  viewedAt: string | null;
  plannedAt: string | null;
  declinedAt: string | null;
  doneAt: string | null;
  /** How many people asked for it (customers and staff, them included). */
  people: number;
  /** Its place in line (1 = next); null once it is complete or declined. */
  queuePosition: number | null;
  queueTotal: number;
  /** A screen recording still being written up (no request yet — negative id). */
  writing: boolean;
  videos: StaffRequestVideo[];
  attachments: StaffRequestFile[];
}

async function failure(res: Response, fallback: string): Promise<Error> {
  const body = (await res.json().catch(() => ({}))) as { message?: string | string[] };
  const message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
  return new Error(message ?? fallback);
}

export async function fetchStaffRequests(token: string): Promise<StaffRequest[]> {
  const res = await fetchWithAuth(token, '/api/staff-requests');
  if (!res.ok) throw await failure(res, 'Could not load your requests.');
  return res.json() as Promise<StaffRequest[]>;
}

/** A typed bug / suggestion, sent as a form with the files attached (up to 10). */
export async function createStaffRequest(
  token: string,
  input: { summary: string; request?: string; type?: FeatureType },
  files: File[] = [],
): Promise<StaffRequest> {
  const form = new FormData();
  form.append('summary', input.summary);
  if (input.request) form.append('request', input.request);
  if (input.type) form.append('type', input.type);
  for (const f of files) form.append('files', f, f.name);
  const res = await fetchWithAuth(token, '/api/staff-requests', { method: 'POST', body: form });
  if (!res.ok) throw await failure(res, 'Could not send your request.');
  return res.json() as Promise<StaffRequest>;
}

/** The request itself when only they asked, else only them from it. */
export async function deleteStaffRequest(
  token: string,
  id: number,
): Promise<{ deleted: 'REQUEST' | 'LINK' }> {
  const res = await fetchWithAuth(token, `/api/staff-requests/${id}`, { method: 'DELETE' });
  if (!res.ok) throw await failure(res, 'Could not delete the request.');
  return res.json() as Promise<{ deleted: 'REQUEST' | 'LINK' }>;
}

export async function addStaffRequestFiles(
  token: string,
  requestId: number,
  files: File[],
): Promise<StaffRequest> {
  const form = new FormData();
  for (const f of files) form.append('files', f, f.name);
  const res = await fetchWithAuth(token, `/api/staff-requests/${requestId}/attachments`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) throw await failure(res, 'Could not add the files.');
  return res.json() as Promise<StaffRequest>;
}

export async function deleteStaffRequestFile(token: string, fileId: number): Promise<void> {
  const res = await fetchWithAuth(token, `/api/staff-requests/attachments/${fileId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw await failure(res, 'Could not remove the file.');
}

/** Starts a screen recording; the browser then streams it over `/api/live/ws`. */
export async function startStaffRecording(
  token: string,
  input: { type: FeatureType; summary?: string; details?: string },
): Promise<{ sessionId: number; maxMinutes: number }> {
  const res = await fetchWithAuth(token, '/api/staff-requests/record', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw await failure(res, 'Could not start the recording.');
  return res.json() as Promise<{ sessionId: number; maxMinutes: number }>;
}

export async function stopStaffRecording(token: string, sessionId: number): Promise<void> {
  await fetchWithAuth(token, `/api/staff-requests/record/${sessionId}/stop`, {
    method: 'POST',
  }).catch(() => undefined);
}

/** One of their own videos. Token in the query string — a <video> cannot send a header. */
export function staffRequestVideoUrl(token: string, videoId: number): string {
  return `/api/staff-requests/videos/${videoId}?token=${encodeURIComponent(token)}`;
}

/** One of their own files, opened in a new tab. */
export function staffRequestFileUrl(token: string, fileId: number): string {
  return `/api/staff-requests/attachments/${fileId}?token=${encodeURIComponent(token)}`;
}
