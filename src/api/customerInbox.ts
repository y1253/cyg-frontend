import { http } from './client';

/**
 * `GET /customer-inbox` — the address customers email (step12). Since step11 (2026-12-24) it
 * is agent@<our domain> through SendGrid, so there is nothing to connect. ADMIN only.
 */
export interface CustomerInbox {
  /** agent@email.cygfinance.com; null = `CUSTOMER_ALIAS` is not set on the server. */
  address: string | null;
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
