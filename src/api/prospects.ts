import { http } from './client';

/** step12f: a phone with no account that talked to the customer site's AI salesperson. */
export interface Prospect {
  id: number;
  phone: string;
  /** SMS | WHATSAPP | CALL */
  firstChannel: string;
  lastContactAt: string;
  createdAt: string;
  messageCount: number;
  lastText: string | null;
  /** The "Reply YES" sign-up offer was sent. */
  signupOfferedAt: string | null;
  signedUpAt: string | null;
  /** The account they opened. */
  customer: { id: number; name: string } | null;
}

export interface ProspectMessage {
  id: number;
  /** SMS | WHATSAPP | CALL */
  channel: string;
  /** USER | ASSISTANT */
  role: string;
  text: string;
  callSid: string | null;
  createdAt: string;
}

export function fetchProspects(token: string): Promise<Prospect[]> {
  return http({ url: '/api/prospects', token, errorMessage: 'Failed to load the prospects' });
}

export function fetchProspectMessages(token: string, id: number): Promise<ProspectMessage[]> {
  return http({ url: `/api/prospects/${id}/messages`, token, errorMessage: 'Failed to load the conversation' });
}
