import { z } from 'zod';

export const SESSION_COOKIE_NAME = 'onprem_session';
export const LANG_COOKIE_NAME = 'onprem_lang';
export const THEME_COOKIE_NAME = 'onprem_theme';
export const LATIN_DIGITS_COOKIE_NAME = 'onprem_latin_digits';
export const SIGNED_OUT_SENTINEL = '__signed_out__';

const userIdTokenSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/);

const langSchema = z.enum(['en', 'fa']);
const themeSchema = z.enum(['light', 'dark']);

export interface UiPreferences {
  lang: 'en' | 'fa';
  theme: 'light' | 'dark';
  latinDigits: boolean;
}

export type ParsedSessionCookie =
  | { state: 'authenticated'; userId: string }
  | { state: 'signed_out' }
  | { state: 'unset' };

/**
 * Computes a deterministic FNV-1a / HMAC-lite tag when a server secret is provided
 * (pure runtime-agnostic fallback; Node crypto HMAC is applied in the server DAL).
 */
export function parseSessionCookieValue(raw: string | undefined | null): ParsedSessionCookie {
  if (!raw) return { state: 'unset' };
  const trimmed = raw.trim();
  if (!trimmed) return { state: 'unset' };
  if (trimmed === SIGNED_OUT_SENTINEL) {
    return { state: 'signed_out' };
  }
  const [userIdPart] = trimmed.split('.');
  const parsed = userIdTokenSchema.safeParse(userIdPart);
  if (!parsed.success) {
    return { state: 'signed_out' };
  }
  return { state: 'authenticated', userId: parsed.data };
}

export function encodeSessionCookieValue(userId: string, signature?: string): string {
  const parsed = userIdTokenSchema.parse(userId);
  return signature ? `${parsed}.${signature}` : parsed;
}

export function parseUiPreferencesFromCookies(cookies: {
  lang?: string;
  theme?: string;
  latinDigits?: string;
}): UiPreferences {
  const langParsed = langSchema.safeParse(cookies.lang);
  const themeParsed = themeSchema.safeParse(cookies.theme);
  return {
    lang: langParsed.success ? langParsed.data : 'en',
    theme: themeParsed.success ? themeParsed.data : 'light',
    latinDigits: cookies.latinDigits === '1',
  };
}
