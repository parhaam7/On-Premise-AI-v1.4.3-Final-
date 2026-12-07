import { AppError } from '@core/index.ts';
import { createSeedDatabase } from '../domain/seed.ts';
import { isValidDatabaseBackup, refreshStaleTelemetry } from '../domain/logic.ts';
import type { AppDatabase } from '../domain/types.ts';

const DEMO_STORAGE_KEY = 'onprem.m3.v5.db';

export type MockSimulationMode = 'normal' | 'empty' | 'error';

export interface MockStoreOptions {
  persistDemoState?: boolean;
  /**
   * When true, skips synchronous localStorage hydration in the constructor so SSR
   * and initial client hydration render identical HTML. Call `hydrateFromStorage()`
   * inside a post-hydration `useEffect`.
   */
  deferStorageHydration?: boolean;
  latencyMs?: number;
  now?: number;
}

function readDemoBackup(): AppDatabase | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidDatabaseBackup(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeDemoBackup(db: AppDatabase): void {
  if (typeof window === 'undefined') return;
  try {
    // Strip user passwords before persisting non-sensitive demo state in localStorage
    const sanitized: AppDatabase = {
      ...db,
      users: db.users.map((u) => ({ ...u, password: '' })),
    };
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export class MockWorkspaceStore {
  private db: AppDatabase;
  private activeUserId: string | null = 'admin';
  private simulationMode: MockSimulationMode = 'normal';
  private readonly persistDemoState: boolean;
  private latencyMs: number;

  constructor(options: MockStoreOptions = {}) {
    this.persistDemoState = options.persistDemoState ?? true;
    this.latencyMs = options.latencyMs ?? 0;
    const now = options.now ?? Date.now();
    const seed = createSeedDatabase(now);

    if (this.persistDemoState && !options.deferStorageHydration) {
      this.db = this.mergeSavedBackup(seed, now);
    } else {
      this.db = seed;
    }
  }

  private mergeSavedBackup(seed: AppDatabase, now: number): AppDatabase {
    const saved = readDemoBackup();
    if (!saved) return seed;
    const seedPasswords = new Map(seed.users.map((u) => [u.id, u.password]));
    const hydrated: AppDatabase = {
      ...saved,
      users: saved.users.map((u) => ({
        ...u,
        password: u.password || seedPasswords.get(u.id) || 'demo1234',
      })),
      settings: {
        ...seed.settings,
        ...saved.settings,
        siteName:
          !saved.settings.siteName || saved.settings.siteName === 'On Premise AI'
            ? seed.settings.siteName
            : saved.settings.siteName,
      },
    };
    return refreshStaleTelemetry(hydrated, seed, now);
  }

  /**
   * Post-hydration storage loader for Next.js client runtime.
   * Returns the restored database if a valid localStorage backup exists, otherwise null.
   */
  hydrateFromStorage(now = Date.now()): AppDatabase | null {
    if (!this.persistDemoState || typeof window === 'undefined') return null;
    const saved = readDemoBackup();
    if (!saved) return null;
    const seed = createSeedDatabase(now);
    const merged = this.mergeSavedBackup(seed, now);
    this.db = merged;
    return merged;
  }

  getDb(): AppDatabase {
    return this.db;
  }

  setDb(next: AppDatabase): AppDatabase {
    this.db = next;
    if (this.persistDemoState) {
      writeDemoBackup(next);
    }
    return this.db;
  }

  reset(now = Date.now()): AppDatabase {
    this.simulationMode = 'normal';
    this.activeUserId = 'admin';
    return this.setDb(createSeedDatabase(now));
  }

  getActiveUserId(): string | null {
    return this.activeUserId;
  }

  setActiveUserId(userId: string | null): void {
    this.activeUserId = userId;
  }

  getSimulationMode(): MockSimulationMode {
    return this.simulationMode;
  }

  setSimulationMode(mode: MockSimulationMode): void {
    this.simulationMode = mode;
  }

  setLatencyMs(ms: number): void {
    this.latencyMs = Math.max(0, ms);
  }

  async wait(signal?: AbortSignal): Promise<void> {
    if (signal?.aborted) {
      throw new AppError({
        code: 'TIMEOUT',
        message: 'Mock request aborted.',
        retryable: false,
      });
    }

    if (this.latencyMs > 0) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          signal?.removeEventListener('abort', onAbort);
          resolve();
        }, this.latencyMs);

        const onAbort = () => {
          clearTimeout(timer);
          reject(
            new AppError({
              code: 'TIMEOUT',
              message: 'Mock request aborted.',
              retryable: false,
            })
          );
        };

        signal?.addEventListener('abort', onAbort, { once: true });
      });
    }

    if (this.simulationMode === 'error') {
      throw new AppError({
        code: 'SERVER',
        status: 503,
        message: 'Simulated backend unavailability (mock error mode).',
        retryable: true,
      });
    }
  }
}
