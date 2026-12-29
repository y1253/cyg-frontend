import { http } from './client';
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
  /** step11 (2026-12-28): their private chat with the team — messages, the team's unread ones. */
  chatCount: number;
  chatUnread: number;
}

/** step11 (2026-12-28): one message of a staff asker's private chat with the team. */
export interface StaffChatMessage {
  id: number;
  /** IN = they wrote, OUT = the team. */
  direction: 'IN' | 'OUT';
  text: string;
  createdAt: string;
  author: { id: number; name: string } | null;
}

export function fetchStaffRequestChat(token: string, requestId: number): Promise<StaffChatMessage[]> {
  return http({ url: `/api/staff-requests/${requestId}/chat`, token, errorMessage: 'Could not load the chat.' });
}

export function sendStaffRequestChat(token: string, requestId: number, text: string): Promise<StaffChatMessage[]> {
  return http({
    method: 'POST',
    url: `/api/staff-requests/${requestId}/chat`,
    data: { text },
    token,
    errorMessage: 'Could not send the message.',
  });
}

export function fetchStaffRequests(token: string): Promise<StaffRequest[]> {
  return http({ url: '/api/staff-requests', token, errorMessage: 'Could not load your requests.' });
}

/** A typed bug / suggestion, sent as a form with the files attached (up to 10). */
export function createStaffRequest(
  token: string,
  input: { summary: string; request?: string; type?: FeatureType },
  files: File[] = [],
): Promise<StaffRequest> {
  const form = new FormData();
  form.append('summary', input.summary);
  if (input.request) form.append('request', input.request);
  if (input.type) form.append('type', input.type);
  for (const f of files) form.append('files', f, f.name);
  return http({
    method: 'POST',
    url: '/api/staff-requests',
    data: form,
    token,
    errorMessage: 'Could not send your request.',
  });
}

/** The request itself when only they asked, else only them from it. */
export function deleteStaffRequest(
  token: string,
  id: number,
): Promise<{ deleted: 'REQUEST' | 'LINK' }> {
  return http({
    method: 'DELETE',
    url: `/api/staff-requests/${id}`,
    token,
    errorMessage: 'Could not delete the request.',
  });
}

export function addStaffRequestFiles(
  token: string,
  requestId: number,
  files: File[],
): Promise<StaffRequest> {
  const form = new FormData();
  for (const f of files) form.append('files', f, f.name);
  return http({
    method: 'POST',
    url: `/api/staff-requests/${requestId}/attachments`,
    data: form,
    token,
    errorMessage: 'Could not add the files.',
  });
}

export async function deleteStaffRequestFile(token: string, fileId: number): Promise<void> {
  await http({
    method: 'DELETE',
    url: `/api/staff-requests/attachments/${fileId}`,
    token,
    errorMessage: 'Could not remove the file.',
  });
}

/** Starts a screen recording; the browser then streams it over `/api/live/ws`. */
export function startStaffRecording(
  token: string,
  input: { type: FeatureType; summary?: string; details?: string },
): Promise<{ sessionId: number; maxMinutes: number }> {
  return http({
    method: 'POST',
    url: '/api/staff-requests/record',
    data: input,
    token,
    errorMessage: 'Could not start the recording.',
  });
}

/** Best effort: every failure is ignored (a 401 still signs out). */
export async function stopStaffRecording(token: string, sessionId: number): Promise<void> {
  await http({
    method: 'POST',
    url: `/api/staff-requests/record/${sessionId}/stop`,
    token,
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
