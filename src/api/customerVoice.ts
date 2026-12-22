import { http } from './client';

/** step12: the customer site's AI phone (Customer site → AI phone). */
export type AiVoiceOption = { id: string; label: string; gender: 'female' | 'male' | 'neutral' };
export type AiLanguageOption = { id: string; label: string };

export type CustomerVoice = {
  enabled: boolean;
  /** step12f: phones with no account (text, WhatsApp, call) talk to the AI salesperson. */
  salesEnabled: boolean;
  voice: string;
  /** null = the generated "Hi <first name>…". */
  greeting: string | null;
  maxMinutes: number;
  /** The language every call starts in; a caller who speaks another is followed. */
  language: string;
  updatedAt: string;
  voices: AiVoiceOption[];
  languages: AiLanguageOption[];
  /** The receipt numbers that answer with the AI. */
  numbers: string[];
};

export type CustomerVoiceChange = Partial<Pick<CustomerVoice, 'enabled' | 'salesEnabled' | 'voice' | 'greeting' | 'maxMinutes' | 'language'>>;

const URL = '/api/customer-voice';

export function fetchCustomerVoice(token: string): Promise<CustomerVoice> {
  return http({ url: URL, token, errorMessage: 'Could not load the AI phone settings' });
}

export function updateCustomerVoice(token: string, change: CustomerVoiceChange): Promise<CustomerVoice> {
  return http({
    method: 'PATCH',
    url: URL,
    data: change,
    token,
    errorMessage: 'Could not save the AI phone settings',
  });
}
