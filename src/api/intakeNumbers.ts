import { APIClient, http, isApiStatus } from './client';
import { ReleaseLockedError } from './phone';

/** A number customers text receipts to (`IntakeNumber`). Rows are history: released, never deleted. */
export interface IntakeNumber {
  id: number;
  sid: string;
  phoneNumber: string;
  region: string | null;
  country: string | null;
  label: string | null;
  providerReleaseAfter: string | null;
  createdAt: string;
  releasedAt: string | null;
  /** Meta's id once the number is on the firm's WhatsApp account; null = WhatsApp off. */
  whatsappPhoneNumberId: string | null;
  /** null = off. Texts keep working whatever this says. */
  whatsappStatus: IntakeWhatsAppStatus | null;
  whatsappError: string | null;
  /** How Meta sent the code while one is pending. */
  whatsappCodeMethod: 'SMS' | 'VOICE' | null;
}

export type IntakeWhatsAppStatus = 'PENDING_CODE' | 'VERIFYING' | 'CONNECTED' | 'FAILED';

/** Still being set up — the tab polls while any number is in one of these. */
export const isWhatsAppSettingUp = (n: IntakeNumber) =>
  n.whatsappStatus === 'PENDING_CODE' || n.whatsappStatus === 'VERIFYING';

/** Whose numbers: the customer site's receipt line, or the AI support line of company owners. */
export type NumberLine = 'intake' | 'support';

const BASE: Record<NumberLine, string> = {
  intake: '/api/intake-numbers',
  support: '/api/ai-support/numbers',
};

const numbersOf = (line: NumberLine) => new APIClient<IntakeNumber>(BASE[line]);

export function fetchIntakeNumbers(token: string, line: NumberLine): Promise<IntakeNumber[]> {
  return numbersOf(line).getAll({ token, errorMessage: 'Failed to load the numbers' });
}

/** Buys the number on SignalWire (a receipt number is then listed on cygfinance.com). Irreversible and billable. */
export function buyIntakeNumber(
  token: string,
  line: NumberLine,
  data: { phoneNumber: string; region?: string | null; country?: string; label?: string },
): Promise<IntakeNumber> {
  return numbersOf(line).post(
    {
      phoneNumber: data.phoneNumber,
      ...(data.region ? { region: data.region } : {}),
      ...(data.country ? { country: data.country } : {}),
      ...(data.label ? { label: data.label } : {}),
    },
    { token, errorMessage: 'Failed to buy the number' },
  );
}

/**
 * Disconnects (releases) the number. A lock SignalWire still holds throws
 * `ReleaseLockedError`; `deferIfLocked` takes it off the site now and releases it later.
 */
export async function releaseIntakeNumber(
  token: string,
  line: NumberLine,
  id: number,
  deferIfLocked = false,
): Promise<void> {
  try {
    await http<unknown>({
      method: 'DELETE',
      url: `${BASE[line]}/${id}${deferIfLocked ? '?deferIfLocked=true' : ''}`,
      token,
      errorMessage: 'Failed to disconnect the number',
    });
  } catch (e) {
    if (isApiStatus(e, 409)) {
      const body = (e.body ?? {}) as { code?: string; releasableAt?: string; message?: string };
      if (body.code === 'RELEASE_LOCKED' && body.releasableAt) {
        throw new ReleaseLockedError(body.message ?? 'SignalWire cannot release this number yet', body.releasableAt);
      }
    }
    throw e;
  }
}

/** Customers can WhatsApp this number too (texts keep working). Answers with its new state. */
export function enableIntakeWhatsApp(token: string, line: NumberLine, id: number): Promise<IntakeNumber> {
  return http<IntakeNumber>({
    method: 'POST',
    url: `${BASE[line]}/${id}/whatsapp`,
    token,
    errorMessage: 'Failed to turn WhatsApp on',
  });
}

/** WhatsApp off for this number; customers can still text it. */
export function disableIntakeWhatsApp(token: string, line: NumberLine, id: number): Promise<IntakeNumber> {
  return http<IntakeNumber>({
    method: 'DELETE',
    url: `${BASE[line]}/${id}/whatsapp`,
    token,
    errorMessage: 'Failed to turn WhatsApp off',
  });
}
