import 'server-only';
import { z } from 'zod';
import { AppError } from '../errors/AppError.ts';

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const serverEnvSchema = z.object({
  DATA_SOURCE: z.enum(['mock', 'api']).default('mock'),
  API_BASE_URL: z
    .string()
    .trim()
    .refine(isHttpUrl, 'API_BASE_URL must be a valid http(s) URL')
    .default('https://api.example.com/v1'),
  API_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120_000).default(15_000),
  MOCK_LATENCY_MS: z.coerce.number().int().min(0).max(5_000).default(0),
  SESSION_SECRET: z.string().trim().min(16).optional(),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

export type ServerEnvConfig = z.infer<typeof serverEnvSchema>;

export function parseServerEnvConfig(raw: Record<string, unknown>): ServerEnvConfig {
  const normalized: Record<string, unknown> = {
    DATA_SOURCE: raw.DATA_SOURCE || raw.NEXT_PUBLIC_DATA_SOURCE || undefined,
    API_BASE_URL: raw.API_BASE_URL || raw.NEXT_PUBLIC_API_BASE_URL || undefined,
    API_TIMEOUT_MS: raw.API_TIMEOUT_MS || raw.NEXT_PUBLIC_API_TIMEOUT_MS || undefined,
    MOCK_LATENCY_MS: raw.MOCK_LATENCY_MS || raw.NEXT_PUBLIC_MOCK_LATENCY_MS || undefined,
    SESSION_SECRET: raw.SESSION_SECRET || undefined,
    NODE_ENV: raw.NODE_ENV || undefined,
  };

  const result = serverEnvSchema.safeParse(normalized);
  if (!result.success) {
    throw new AppError({
      code: 'VALIDATION',
      message: 'Invalid server environment configuration.',
      details: {
        issues: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
  }
  return result.data;
}

export function getServerEnv(): ServerEnvConfig {
  return parseServerEnvConfig(process.env);
}
