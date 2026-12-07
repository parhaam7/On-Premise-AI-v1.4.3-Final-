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

const publicEnvSchema = z.object({
  NEXT_PUBLIC_DATA_SOURCE: z.enum(['mock', 'api']).default('mock'),
  NEXT_PUBLIC_API_BASE_URL: z
    .string()
    .trim()
    .refine(isHttpUrl, 'NEXT_PUBLIC_API_BASE_URL must be a valid http(s) URL')
    .default('https://api.example.com/v1'),
  NEXT_PUBLIC_API_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120_000).default(15_000),
  NEXT_PUBLIC_MOCK_LATENCY_MS: z.coerce.number().int().min(0).max(5_000).default(0),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .trim()
    .refine(isHttpUrl, 'NEXT_PUBLIC_SITE_URL must be a valid http(s) URL')
    .default('http://localhost:3000'),
});

export type PublicEnvConfig = z.infer<typeof publicEnvSchema>;

export function parsePublicEnvConfig(raw: Record<string, unknown>): PublicEnvConfig {
  const normalized: Record<string, unknown> = {
    NEXT_PUBLIC_DATA_SOURCE: raw.NEXT_PUBLIC_DATA_SOURCE || undefined,
    NEXT_PUBLIC_API_BASE_URL: raw.NEXT_PUBLIC_API_BASE_URL || undefined,
    NEXT_PUBLIC_API_TIMEOUT_MS: raw.NEXT_PUBLIC_API_TIMEOUT_MS || undefined,
    NEXT_PUBLIC_MOCK_LATENCY_MS: raw.NEXT_PUBLIC_MOCK_LATENCY_MS || undefined,
    NEXT_PUBLIC_SITE_URL: raw.NEXT_PUBLIC_SITE_URL || undefined,
  };

  const result = publicEnvSchema.safeParse(normalized);
  if (!result.success) {
    throw new AppError({
      code: 'VALIDATION',
      message: 'Invalid public environment configuration.',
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

/**
 * Explicit static process.env.NEXT_PUBLIC_* references so Next.js inlines them
 * cleanly into client bundles without ever touching server-only environment variables.
 */
function readPublicProcessEnv(): Record<string, unknown> {
  return {
    NEXT_PUBLIC_DATA_SOURCE: process.env.NEXT_PUBLIC_DATA_SOURCE,
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_API_TIMEOUT_MS: process.env.NEXT_PUBLIC_API_TIMEOUT_MS,
    NEXT_PUBLIC_MOCK_LATENCY_MS: process.env.NEXT_PUBLIC_MOCK_LATENCY_MS,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  };
}

export const publicEnv: PublicEnvConfig = parsePublicEnvConfig(readPublicProcessEnv());
