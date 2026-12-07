import {
  createHttpClient,
  createInMemoryAuthTokenProvider,
  publicEnv,
  type AuthTokenProvider,
  type PublicEnvConfig,
} from '@core/index.ts';
import {
  createHttpRepositories,
  createMockRepositories,
  MockWorkspaceStore,
  type AppRepositories,
  type MockStoreOptions,
} from '@features/workspace';

export interface AppContainer {
  repositories: AppRepositories;
  authTokenProvider: AuthTokenProvider;
  mockStore: MockWorkspaceStore | null;
}

export interface CreateAppContainerOptions {
  env?: PublicEnvConfig;
  mockOptions?: MockStoreOptions;
  onUnauthorized?: () => void;
}

export function createAppContainer(options: CreateAppContainerOptions = {}): AppContainer {
  const config = options.env ?? publicEnv;
  const authTokenProvider = createInMemoryAuthTokenProvider();

  if (config.NEXT_PUBLIC_DATA_SOURCE === 'api') {
    const http = createHttpClient({
      baseUrl: config.NEXT_PUBLIC_API_BASE_URL,
      timeoutMs: config.NEXT_PUBLIC_API_TIMEOUT_MS,
      authTokenProvider,
      onUnauthorized: () => {
        authTokenProvider.clear();
        options.onUnauthorized?.();
      },
    });
    return {
      repositories: createHttpRepositories(http, authTokenProvider),
      authTokenProvider,
      mockStore: null,
    };
  }

  const mockStore = new MockWorkspaceStore({
    latencyMs: config.NEXT_PUBLIC_MOCK_LATENCY_MS,
    ...options.mockOptions,
  });

  return {
    repositories: createMockRepositories(mockStore, authTokenProvider),
    authTokenProvider,
    mockStore,
  };
}
