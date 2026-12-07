import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AppError,
  createHttpClient,
  createInMemoryAuthTokenProvider,
  encodeSessionCookieValue,
  isAppError,
  isValidHttpEndpointUrl,
  logger,
  mapHttpStatusToErrorCode,
  normalizeUnknownError,
  parseEnvConfig,
  parseSessionCookieValue,
  parseUiPreferencesFromCookies,
  resetTelemetrySink,
  sanitizeExternalUrl,
  setTelemetrySink,
  SIGNED_OUT_SENTINEL,
  type LogEntry,
} from '../index.ts';
import { parseServerEnvConfig } from '../config/serverEnv.ts';

describe('@core/config public & server env validation', () => {
  it('applies safe autonomous defaults when public NEXT_PUBLIC_* env variables are omitted', () => {
    const config = parseEnvConfig({});
    expect(config.NEXT_PUBLIC_DATA_SOURCE).toBe('mock');
    expect(config.NEXT_PUBLIC_API_BASE_URL).toBe('https://api.example.com/v1');
    expect(config.NEXT_PUBLIC_API_TIMEOUT_MS).toBe(15_000);
    expect(config.NEXT_PUBLIC_MOCK_LATENCY_MS).toBe(0);
    expect(config.NEXT_PUBLIC_SITE_URL).toBe('http://localhost:3000');
  });

  it('parses valid api mode NEXT_PUBLIC_* env overrides', () => {
    const config = parseEnvConfig({
      NEXT_PUBLIC_DATA_SOURCE: 'api',
      NEXT_PUBLIC_API_BASE_URL: 'https://sub2api.internal.corp/api/v1',
      NEXT_PUBLIC_API_TIMEOUT_MS: '8000',
      NEXT_PUBLIC_MOCK_LATENCY_MS: '120',
      NEXT_PUBLIC_SITE_URL: 'https://ai.internal.corp',
    });
    expect(config.NEXT_PUBLIC_DATA_SOURCE).toBe('api');
    expect(config.NEXT_PUBLIC_API_BASE_URL).toBe('https://sub2api.internal.corp/api/v1');
    expect(config.NEXT_PUBLIC_API_TIMEOUT_MS).toBe(8_000);
    expect(config.NEXT_PUBLIC_MOCK_LATENCY_MS).toBe(120);
    expect(config.NEXT_PUBLIC_SITE_URL).toBe('https://ai.internal.corp');
  });

  it('fails fast with a typed error on invalid public API base URL', () => {
    expect(() =>
      parseEnvConfig({
        NEXT_PUBLIC_API_BASE_URL: 'not-a-valid-url',
      })
    ).toThrow(/Invalid public environment configuration/i);
  });

  it('parses server-only env configuration with safe defaults and overrides', () => {
    const defaults = parseServerEnvConfig({});
    expect(defaults.DATA_SOURCE).toBe('mock');
    expect(defaults.API_TIMEOUT_MS).toBe(15_000);
    expect(defaults.SESSION_SECRET).toBeUndefined();

    const prod = parseServerEnvConfig({
      DATA_SOURCE: 'api',
      API_BASE_URL: 'https://internal-gateway.corp/v1',
      API_TIMEOUT_MS: '5000',
      SESSION_SECRET: 'super-long-server-signing-secret-1234',
    });
    expect(prod.DATA_SOURCE).toBe('api');
    expect(prod.API_BASE_URL).toBe('https://internal-gateway.corp/v1');
    expect(prod.API_TIMEOUT_MS).toBe(5000);
    expect(prod.SESSION_SECRET).toBe('super-long-server-signing-secret-1234');
  });
});

describe('@core/auth session & UI preference cookie codecs', () => {
  it('encodes and validates session cookie values safely', () => {
    expect(parseSessionCookieValue(undefined)).toEqual({ state: 'unset' });
    expect(parseSessionCookieValue(SIGNED_OUT_SENTINEL)).toEqual({ state: 'signed_out' });
    expect(parseSessionCookieValue(encodeSessionCookieValue('sara'))).toEqual({
      state: 'authenticated',
      userId: 'sara',
    });
    expect(parseSessionCookieValue('invalid user id with spaces!')).toEqual({
      state: 'signed_out',
    });
  });

  it('parses UI preference cookies with deterministic SSR defaults', () => {
    expect(parseUiPreferencesFromCookies({})).toEqual({
      lang: 'en',
      theme: 'light',
      latinDigits: false,
    });

    expect(
      parseUiPreferencesFromCookies({
        lang: 'fa',
        theme: 'dark',
        latinDigits: '1',
      })
    ).toEqual({
      lang: 'fa',
      theme: 'dark',
      latinDigits: true,
    });
  });
});

describe('@core/errors AppError taxonomy', () => {
  it('maps HTTP status codes into the AppError taxonomy', () => {
    expect(mapHttpStatusToErrorCode(401)).toBe('AUTH');
    expect(mapHttpStatusToErrorCode(403)).toBe('FORBIDDEN');
    expect(mapHttpStatusToErrorCode(404)).toBe('NOT_FOUND');
    expect(mapHttpStatusToErrorCode(408)).toBe('TIMEOUT');
    expect(mapHttpStatusToErrorCode(422)).toBe('VALIDATION');
    expect(mapHttpStatusToErrorCode(503)).toBe('SERVER');
  });

  it('normalizes AbortError, TypeError network errors, and unknown throws', () => {
    const abortErr = new DOMException('Aborted', 'AbortError');
    expect(normalizeUnknownError(abortErr).code).toBe('TIMEOUT');

    const netErr = new TypeError('Failed to fetch');
    const normalizedNet = normalizeUnknownError(netErr);
    expect(normalizedNet.code).toBe('NETWORK');
    expect(normalizedNet.retryable).toBe(true);

    const existing = new AppError({ code: 'AUTH', message: 'Expired token', status: 401 });
    expect(normalizeUnknownError(existing)).toBe(existing);
    expect(isAppError(existing)).toBe(true);
    expect(normalizeUnknownError('raw string').code).toBe('UNKNOWN');
  });
});

describe('@core/security URL allowlist & in-memory AuthTokenProvider', () => {
  it('allowlists safe protocols and blocks javascript:/data: injection vectors', () => {
    expect(sanitizeExternalUrl('https://docs.onprem.example/guide')).toBe(
      'https://docs.onprem.example/guide'
    );
    expect(sanitizeExternalUrl('mailto:support@onprem.example')).toBe(
      'mailto:support@onprem.example'
    );
    expect(sanitizeExternalUrl('javascript:alert(document.cookie)')).toBeNull();
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(isValidHttpEndpointUrl('https://gateway.internal/v1')).toBe(true);
    expect(isValidHttpEndpointUrl('ftp://gateway.internal/v1')).toBe(false);
  });

  it('stores auth tokens strictly in memory without touching localStorage', () => {
    const spySetItem = vi.spyOn(Storage.prototype, 'setItem');
    const provider = createInMemoryAuthTokenProvider();
    expect(provider.getAccessToken()).toBeNull();
    provider.setAccessToken('ephemeral-jwt-token');
    expect(provider.getAccessToken()).toBe('ephemeral-jwt-token');
    provider.clear();
    expect(provider.getAccessToken()).toBeNull();
    expect(spySetItem).not.toHaveBeenCalled();
    spySetItem.mockRestore();
  });
});

describe('@core/http HttpClient & observability sink', () => {
  afterEach(() => {
    resetTelemetrySink();
  });

  it('injects Authorization Bearer header, sends credentials include, and returns parsed JSON', async () => {
    const auth = createInMemoryAuthTokenProvider();
    auth.setAccessToken('tok-abc-123');

    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      expect(String(input)).toBe('https://api.example.com/v1/admin/users?page=2&search=sara');
      expect(init?.credentials).toBe('include');
      expect(init?.cache).toBe('no-store');
      const headers = new Headers(init?.headers);
      expect(headers.get('Authorization')).toBe('Bearer tok-abc-123');
      return new Response(JSON.stringify({ items: [{ id: 'sara' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const http = createHttpClient({
      baseUrl: 'https://api.example.com/v1',
      authTokenProvider: auth,
      fetchImpl: fetchMock,
    });

    const payload = await http.get('/admin/users', { query: { page: 2, search: 'sara' } });
    expect(payload).toEqual({ items: [{ id: 'sara' }] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('triggers onUnauthorized on 401 and emits structured telemetry on 500 errors', async () => {
    const logs: LogEntry[] = [];
    setTelemetrySink({
      emit: (entry) => {
        logs.push(entry);
      },
    });
    const onUnauthorized = vi.fn();

    const http401 = createHttpClient({
      baseUrl: 'https://api.example.com/v1',
      onUnauthorized,
      fetchImpl: async () =>
        new Response(JSON.stringify({ message: 'Session expired', request_id: 'req-401' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
    });

    await expect(http401.get('/auth/me')).rejects.toMatchObject({
      code: 'AUTH',
      status: 401,
      details: { requestId: 'req-401', endpoint: '/auth/me' },
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    const http500 = createHttpClient({
      baseUrl: 'https://api.example.com/v1',
      fetchImpl: async () =>
        new Response(JSON.stringify({ error: 'Upstream timeout' }), {
          status: 503,
          headers: { 'content-type': 'application/json' },
        }),
    });

    await expect(http500.get('/admin/dashboard/stats')).rejects.toMatchObject({
      code: 'SERVER',
      status: 503,
      retryable: true,
    });
    expect(logs.some((entry) => entry.event === 'http.response_error')).toBe(true);
    logger.info('test.completed');
    expect(logs.some((entry) => entry.event === 'test.completed')).toBe(true);
  });

  it('normalizes AbortSignal cancellation into TIMEOUT AppError', async () => {
    const controller = new AbortController();
    controller.abort();

    const http = createHttpClient({
      baseUrl: 'https://api.example.com/v1',
      fetchImpl: async (_input, init) => {
        if (init?.signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        return new Response('{}', { status: 200 });
      },
    });

    await expect(http.get('/admin/users', { signal: controller.signal })).rejects.toMatchObject({
      code: 'TIMEOUT',
    });
  });
});
