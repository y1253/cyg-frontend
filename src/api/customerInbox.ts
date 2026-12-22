import { http } from './client';

/** `GET /customer-inbox` — the firm mailbox customers email (step12). ADMIN only. */
export interface CustomerInbox {
  connected: boolean;
  provider: 'GOOGLE' | 'MICROSOFT' | null;
  emailAddress: string | null;
  connectedAt: string | null;
  lastSyncAt: string | null;
  lastError: string | null;
  /** The AI answers (INTAKE_AI_REPLY=1); off = files are filed, nothing is sent back. */
  replying: boolean;
  messages: Array<{
    id: number;
    fromEmail: string;
    subject: string | null;
    customerId: number | null;
    customerName: string | null;
    /** ANSWERED | FILED | UNKNOWN_SENDER | SKIPPED | FAILED */
    status: string;
    error: string | null;
    receivedAt: string;
  }>;
}

export function fetchCustomerInbox(token: string): Promise<CustomerInbox> {
  return http({ url: '/api/customer-inbox', token, errorMessage: 'Failed to load the customer inbox' });
}

export async function customerInboxAuthUrl(
  token: string,
  provider: 'google' | 'microsoft',
  kind: 'work' | 'personal' = 'personal',
): Promise<string> {
  const body = await http<{ authUrl: string }>({
    url: `/api/customer-inbox/auth-url?provider=${provider}&kind=${kind}`,
    token,
    errorMessage: 'Could not start the connection',
  });
  return body.authUrl;
}

export async function syncCustomerInbox(token: string): Promise<void> {
  await http({ method: 'POST', url: '/api/customer-inbox/sync', token, errorMessage: 'Could not check the inbox' });
}

export async function disconnectCustomerInbox(token: string): Promise<void> {
  await http({
    method: 'DELETE',
    url: '/api/customer-inbox',
    token,
    errorMessage: 'Could not disconnect the inbox',
  });
}
