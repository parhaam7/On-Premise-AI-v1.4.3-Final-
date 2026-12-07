export type AppErrorCode =
  | 'NETWORK'
  | 'TIMEOUT'
  | 'VALIDATION'
  | 'AUTH'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'SERVER'
  | 'UNKNOWN';

export interface AppErrorDetails {
  fieldErrors?: Record<string, string[]>;
  issues?: ReadonlyArray<{ path: string; message: string }>;
  endpoint?: string;
  requestId?: string;
}

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status?: number;
  readonly details?: AppErrorDetails;
  readonly cause?: unknown;
  readonly retryable: boolean;

  constructor(options: {
    code: AppErrorCode;
    message: string;
    status?: number;
    details?: AppErrorDetails;
    cause?: unknown;
    retryable?: boolean;
  }) {
    super(options.message);
    this.name = 'AppError';
    this.code = options.code;
    this.status = options.status;
    this.details = options.details;
    this.cause = options.cause;
    this.retryable =
      options.retryable ??
      (options.code === 'NETWORK' || options.code === 'TIMEOUT' || options.code === 'SERVER');
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function normalizeUnknownError(error: unknown, fallbackMessage = 'Unexpected error'): AppError {
  if (isAppError(error)) return error;
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new AppError({
      code: 'TIMEOUT',
      message: 'Request was cancelled or timed out.',
      cause: error,
      retryable: true,
    });
  }
  if (error instanceof TypeError) {
    return new AppError({
      code: 'NETWORK',
      message: error.message || 'Network request failed.',
      cause: error,
      retryable: true,
    });
  }
  if (error instanceof Error) {
    return new AppError({
      code: 'UNKNOWN',
      message: error.message || fallbackMessage,
      cause: error,
      retryable: false,
    });
  }
  return new AppError({
    code: 'UNKNOWN',
    message: fallbackMessage,
    cause: error,
    retryable: false,
  });
}

export function mapHttpStatusToErrorCode(status: number): AppErrorCode {
  if (status === 400 || status === 422) return 'VALIDATION';
  if (status === 401) return 'AUTH';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 408 || status === 504) return 'TIMEOUT';
  if (status >= 500) return 'SERVER';
  return 'UNKNOWN';
}
