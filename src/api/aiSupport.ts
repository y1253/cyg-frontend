import { http } from './client';

/** Step11 (2027-01-01): the AI a company's owner texts, WhatsApps, emails or calls (server: `ai-support`). */
export type SupportChannel = 'SMS' | 'WHATSAPP' | 'EMAIL' | 'CALL';

export const SUPPORT_CHANNEL_LABEL: Record<SupportChannel, string> = {
  SMS: 'Text',
  WHATSAPP: 'WhatsApp',
  EMAIL: 'Email',
  CALL: 'Phone call',
};

export interface SupportConversation {
  id: number;
  channel: SupportChannel;
  /** The owner's phone (E.164) or email address. */
  peer: string;
  /** Our number or address. */
  line: string | null;
  lastMessageAt: string;
  messages: number;
  subject: string | null;
  preview: string;
  direction: 'IN' | 'OUT';
  /** The last message could not be sent. */
  failed: boolean;
}

export interface SupportFile {
  id: number;
  filename: string;
  mimeType: string;
  size: number;
  kind: string | null;
}

export interface SupportMessage {
  id: number;
  direction: 'IN' | 'OUT';
  /** CALL: `body` is what was said. ALERT: new bank transactions. */
  kind: 'MESSAGE' | 'CALL' | 'ALERT';
  subject: string | null;
  body: string;
  status: 'RECEIVED' | 'SENDING' | 'SENT' | 'FAILED';
  error: string | null;
  durationSec: number | null;
  createdAt: string;
  files: SupportFile[];
}

export interface SupportMessagesPage {
  /** Oldest first. */
  items: SupportMessage[];
  nextBefore: number | null;
}

const of = (companyId: number) => `/api/companies/${companyId}/ai-support`;

export const fetchSupportConversations = (token: string, companyId: number) =>
  http<SupportConversation[]>({
    url: `${of(companyId)}/conversations`,
    token,
    errorMessage: 'Failed to load the AI support conversations',
  });

export const fetchSupportMessages = (
  token: string,
  companyId: number,
  conversationId: number,
  before?: number,
) =>
  http<SupportMessagesPage>({
    url: `${of(companyId)}/conversations/${conversationId}/messages`,
    params: before ? { before } : {},
    token,
    errorMessage: 'Failed to load the conversation',
  });

/** Whether the owner is told about new bank transactions, and how. */
export interface SupportSettings {
  bankAlerts: boolean;
  alertChannel: Exclude<SupportChannel, 'CALL'>;
}

export const fetchSupportSettings = (token: string, companyId: number) =>
  http<SupportSettings>({
    url: `${of(companyId)}/settings`,
    token,
    errorMessage: 'Failed to load the setting',
  });

export const saveSupportSettings = (
  token: string,
  companyId: number,
  data: Partial<SupportSettings>,
) =>
  http<SupportSettings>({
    method: 'PATCH',
    url: `${of(companyId)}/settings`,
    data,
    token,
    errorMessage: 'Failed to save the setting',
  });

export interface SupportEmailAddress {
  id: number;
  address: string;
  active: boolean;
}

export const fetchSupportEmails = (token: string) =>
  http<SupportEmailAddress[]>({
    url: '/api/ai-support/emails',
    token,
    errorMessage: 'Failed to load the email address',
  });
