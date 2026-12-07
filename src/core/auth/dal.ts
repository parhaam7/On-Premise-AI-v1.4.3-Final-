import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { getServerEnv } from '../config/serverEnv.ts';
import {
  encodeSessionCookieValue,
  LANG_COOKIE_NAME,
  LATIN_DIGITS_COOKIE_NAME,
  parseSessionCookieValue,
  parseUiPreferencesFromCookies,
  SESSION_COOKIE_NAME,
  SIGNED_OUT_SENTINEL,
  THEME_COOKIE_NAME,
  type ParsedSessionCookie,
  type UiPreferences,
} from './sessionCodec.ts';

function signUserId(userId: string, secret: string): string {
  return createHmac('sha256', secret).update(userId).digest('base64url');
}

function verifySignedToken(raw: string, secret: string): string | null {
  const parts = raw.split('.');
  if (parts.length !== 2) return null;
  const [userId, providedSig] = parts;
  if (!userId || !providedSig) return null;
  const expectedSig = signUserId(userId, secret);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }
  return userId;
}

/**
 * Per-request deduplicated session cookie reader (Data Access Layer).
 * Verifies HMAC signature whenever SESSION_SECRET is configured.
 */
export const getServerSessionCookie = cache(async (): Promise<ParsedSessionCookie> => {
  const env = getServerEnv();
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return { state: 'unset' };
  if (raw === SIGNED_OUT_SENTINEL) return { state: 'signed_out' };

  if (env.SESSION_SECRET) {
    const verified = verifySignedToken(raw, env.SESSION_SECRET);
    if (!verified) return { state: 'signed_out' };
    return { state: 'authenticated', userId: verified };
  }

  return parseSessionCookieValue(raw);
});

export async function setServerSessionCookie(userId: string): Promise<void> {
  const env = getServerEnv();
  const cookieStore = await cookies();
  const signature = env.SESSION_SECRET ? signUserId(userId, env.SESSION_SECRET) : undefined;
  const value = encodeSessionCookieValue(userId, signature);
  cookieStore.set(SESSION_COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearServerSessionCookie(): Promise<void> {
  const env = getServerEnv();
  const cookieStore = await cookies();
  if (env.DATA_SOURCE === 'mock') {
    cookieStore.set(SESSION_COOKIE_NAME, SIGNED_OUT_SENTINEL, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return;
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Reads non-sensitive UI preferences (lang, theme, digit mode) on the server
 * so root layout emits exact HTML attributes with zero hydration flash.
 */
export const getServerUiPreferences = cache(async (): Promise<UiPreferences> => {
  const cookieStore = await cookies();
  return parseUiPreferencesFromCookies({
    lang: cookieStore.get(LANG_COOKIE_NAME)?.value,
    theme: cookieStore.get(THEME_COOKIE_NAME)?.value,
    latinDigits: cookieStore.get(LATIN_DIGITS_COOKIE_NAME)?.value,
  });
});
