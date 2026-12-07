/**
 * Injectable in-memory auth token provider.
 * Sensitive bearer tokens are NEVER written to localStorage;
 * live deployments may use HttpOnly cookie sessions (credentials: 'include')
 * or inject an in-memory access token via this provider.
 */
export interface AuthTokenProvider {
  getAccessToken: () => string | null;
  setAccessToken: (token: string | null) => void;
  clear: () => void;
}

export function createInMemoryAuthTokenProvider(initialToken: string | null = null): AuthTokenProvider {
  let token: string | null = initialToken;
  return {
    getAccessToken: () => token,
    setAccessToken: (next) => {
      token = next;
    },
    clear: () => {
      token = null;
    },
  };
}
