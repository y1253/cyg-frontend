import { APIClient, http } from './client';

const API = '/api';

/** One day's opening window. `"HH:mm"`, 24-hour — the value an `<input type="time">` gives. */
export interface DayHours {
  open: string;
  close: string;
}

/**
 * The week, indexed **0 = Sunday … 6 = Saturday**, matching `WEEKDAYS` in `lib/cycle.ts`
 * and `TaskSchedule.cycleDay`. `null` means closed all day.
 */
export type WeeklyHours = (DayHours | null)[];

/** Fully resolved settings — what a caller would actually get right now. */
export interface EffectivePhoneSettings {
  timezone: string;
  weeklyHours: WeeklyHours;
  greetingMessage: string;
  afterHoursMessage: string;
  unavailableMessage: string;
  playGreeting: boolean;
  afterHoursHangUp: boolean;
  hoursEnabled: boolean;
  ringTimeoutSeconds: number;
  /**
   * Does an inbound call also ring the ASSIGNED user's own phone?
   *
   * Off adds nothing to the `<Dial>`, so the call flow is byte-identical to what shipped
   * before the feature. Never applies when nobody is assigned — an unrouted call falls back
   * to admins' browsers only.
   */
  ringMobiles: boolean;
  /** `''` means "no voice attribute — take the provider default". */
  voice: string;
  /** PhoneAudio id played while a caller is on hold. `0` means none — silence. */
  holdAudioId: number;
  voicemailEnabled: boolean;
  voicemailPrompt: string;
  voicemailMaxSeconds: number;
  /**
   * Canned texts offered instead of answering a ringing call.
   *
   * Inherited as a WHOLE LIST, like `weeklyHours` — per-entry inheritance is
   * representable and impossible to explain in a UI.
   */
  quickReplies: string[];
}

/** The per-company row as stored. **`null` means "inherit"**, and is the only absence. */
export type PhoneSettingsOverrides = {
  [K in keyof EffectivePhoneSettings]: EffectivePhoneSettings[K] | null;
};

export type SettingsSource = Record<
  keyof EffectivePhoneSettings,
  'company' | 'default'
>;

/** A token an admin can drop into a message. Served by the API so the chips cannot drift. */
export interface Placeholder {
  token: string;
  label: string;
  key: string;
  example: string;
}

export interface PhoneDefaultsResponse {
  defaults: EffectivePhoneSettings & { id: number; singleton: string };
  placeholders: Placeholder[];
}

/**
 * Everything one company's card needs, in a single round trip.
 *
 * `defaults` rides along so a field showing "Use default" can display the inherited value
 * without a second fetch, and `isOpenNow` is computed server-side because the viewer's
 * timezone is not the company's.
 */
export interface CompanyPhoneSettingsResponse {
  companyId: number;
  companyName: string;
  overrides: PhoneSettingsOverrides;
  effective: EffectivePhoneSettings;
  source: SettingsSource;
  defaults: EffectivePhoneSettings;
  isOpenNow: boolean;
  hoursToday: string;
  placeholders: Placeholder[];
}

/** One company's settings: `/api/phone-settings/companies/:companyId`. */
const companySettings = new APIClient<CompanyPhoneSettingsResponse>(`${API}/phone-settings/companies`);

export function fetchPhoneDefaults(
  token: string,
): Promise<PhoneDefaultsResponse> {
  return http<PhoneDefaultsResponse>({
    url: `${API}/phone-settings/defaults`,
    token,
    errorMessage: 'Could not load phone settings',
  });
}

/** Partial update. Fields are non-nullable here — the defaults have nothing to inherit. */
export function updatePhoneDefaults(
  token: string,
  data: Partial<EffectivePhoneSettings>,
): Promise<PhoneDefaultsResponse> {
  return http<PhoneDefaultsResponse>({
    method: 'PATCH',
    url: `${API}/phone-settings/defaults`,
    data,
    token,
    errorMessage: 'Could not save phone settings',
  });
}

export function fetchCompanyPhoneSettings(
  token: string,
  companyId: number,
): Promise<CompanyPhoneSettingsResponse> {
  return companySettings.get(companyId, {
    token,
    errorMessage: 'Could not load this company’s phone settings',
  });
}

/**
 * Partial update of one company's overrides.
 *
 * **Send `null` to clear an override**; omit a key to leave it untouched. The server
 * distinguishes the two with `hasOwnProperty`, so `JSON.stringify` dropping `undefined`
 * is exactly the behaviour we want — a field the form did not touch never appears.
 * (axios serialises a plain object with `JSON.stringify` too.)
 */
export function updateCompanyPhoneSettings(
  token: string,
  companyId: number,
  data: Partial<PhoneSettingsOverrides>,
): Promise<CompanyPhoneSettingsResponse> {
  return companySettings.patch(companyId, data, {
    token,
    errorMessage: 'Could not save phone settings',
  });
}

/** Clear every override so the company inherits the defaults again. */
export function resetCompanyPhoneSettings(
  token: string,
  companyId: number,
): Promise<CompanyPhoneSettingsResponse> {
  return http<CompanyPhoneSettingsResponse>({
    method: 'POST',
    url: `${API}/phone-settings/companies/${companyId}/reset`,
    token,
    errorMessage: 'Could not reset phone settings',
  });
}

/** "What would a caller actually hear?" — read-only; writes nothing. */
export function previewPhoneMessage(
  token: string,
  data: { template: string; companyId?: number; at?: string },
): Promise<{ text: string; isOpen: boolean }> {
  return http<{ text: string; isOpen: boolean }>({
    method: 'POST',
    url: `${API}/phone-settings/preview`,
    data,
    token,
    errorMessage: 'Could not build a preview',
  });
}
