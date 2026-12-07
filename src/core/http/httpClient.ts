import { isRecord } from '@shared/index.ts';
import {
  AppError,
  mapHttpStatusToErrorCode,
  normalizeUnknownError,
} from '../errors/AppError.ts';
import { logger } from '../observability/logger.ts';
import type { AuthTokenProvider } from './authTokenProvider.ts';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface HttpRequestOptions {
  method?: HttpMethod;
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
  cache?: RequestCache;
  next?: {
    revalidate?: number | false;
    tags?: string[];
  };
}

export interface HttpClient {
  request: (path: string, options?: HttpRequestOptions) => Promise<unknown>;
  get: (path: string, options?: Omit<HttpRequestOptions, 'method' | 'body'>) => Promise<unknown>;
  post: (path: string, body?: unknown, options?: Omit<HttpRequestOptions, 'method' | 'body'>) => Promise<unknown>;
  patch: (path: string, body?: unknown, options?: Omit<HttpRequestOptions, 'method' | 'body'>) => Promise<unknown>;
  put: (path: string, body?: unknown, options?: Omit<HttpRequestOptions, 'method' | 'body'>) => Promise<unknown>;
  delete: (path: string, options?: Omit<HttpRequestOptions, 'method' | 'body'>) => Promise<unknown>;
}

export interface CreateHttpClientConfig {
  baseUrl: string;
  timeoutMs?: number;
  authTokenProvider?: AuthTokenProvider;
  onUnauthorized?: () => void;
  fetchImpl?: typeof fetch;
}

function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>
): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${normalizedBase}${normalizedPath}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

function parseErrorPayload(payload: unknown): { message?: string; requestId?: string } {
  if (!isRecord(payload)) return {};
  const message =
    typeof payload.message === 'string'
      ? payload.message
      : typeof payload.error === 'string'
      ? payload.error
      : undefined;
  const requestId =
    typeof payload.request_id === 'string'
      ? payload.request_id
      : typeof payload.requestId === 'string'
      ? payload.requestId
      : undefined;
  return { message, requestId };
}

export function createHttpClient(config: CreateHttpClientConfig): HttpClient {
  const defaultTimeoutMs = config.timeoutMs ?? 15_000;
  const fetchFn = config.fetchImpl ?? globalThis.fetch;

  const request = async (path: string, options: HttpRequestOptions = {}): Promise<unknown> => {
    const method = options.method ?? 'GET';
    const url = buildUrl(config.baseUrl, path, options.query);
    const timeoutMs = options.timeoutMs ?? defaultTimeoutMs;

    const controller = new AbortController();
    let timedOut = false;

    const onExternalAbort = () => controller.abort();
    if (options.signal) {
      if (options.signal.aborted) {
        controller.abort();
      } else {
        options.signal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const timerId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options.headers,
    };

    const token = config.authTokenProvider?.getAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    let serializedBody: string | undefined;
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      serializedBody = JSON.stringify(options.body);
    }

    try {
      const fetchInit: RequestInit & { next?: HttpRequestOptions['next'] } = {
        method,
        headers,
        body: serializedBody,
        credentials: 'include',
        cache: options.cache ?? 'no-store',
        signal: controller.signal,
      };
      if (options.next) {
        fetchInit.next = options.next;
      }
      const response = await fetchFn(url, fetchInit);

      const contentType = response.headers.get('content-type') ?? '';
      let parsedBody: unknown = undefined;

      if (response.status !== 204) {
        if (contentType.includes('application/json')) {
          parsedBody = await response.json();
        } else {
          const text = await response.text();
          parsedBody = text.length > 0 ? text : undefined;
        }
      }

      if (!response.ok) {
        if (response.status === 401) {
          config.onUnauthorized?.();
        }
        const { message, requestId } = parseErrorPayload(parsedBody);
        const appError = new AppError({
          code: mapHttpStatusToErrorCode(response.status),
          status: response.status,
          message: message ?? `HTTP ${response.status} error for ${method} ${path}`,
          details: { endpoint: path, requestId },
        });
        logger.error('http.response_error', {
          method,
          path,
          status: response.status,
          code: appError.code,
          requestId,
        });
        throw appError;
      }

      return parsedBody;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      if (timedOut) {
        const timeoutErr = new AppError({
          code: 'TIMEOUT',
          message: `Request timed out after ${timeoutMs}ms (${method} ${path}).`,
          details: { endpoint: path },
          cause: error,
          retryable: true,
        });
        logger.warn('http.timeout', { method, path, timeoutMs });
        throw timeoutErr;
      }

      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new AppError({
          code: 'TIMEOUT',
          message: `Request aborted (${method} ${path}).`,
          details: { endpoint: path },
          cause: error,
          retryable: false,
        });
      }

      if (error instanceof TypeError) {
        const netErr = new AppError({
          code: 'NETWORK',
          message: `Network request failed for ${method} ${path}.`,
          details: { endpoint: path },
          cause: error,
          retryable: true,
        });
        logger.error('http.network_error', { method, path, message: error.message });
        throw netErr;
      }

      const normalized = normalizeUnknownError(error);
      logger.error('http.unknown_error', { method, path, message: normalized.message });
      throw normalized;
    } finally {
      clearTimeout(timerId);
      if (options.signal) {
        options.signal.removeEventListener('abort', onExternalAbort);
      }
    }
  };

  return {
    request,
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
    put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
    delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
  };
}
