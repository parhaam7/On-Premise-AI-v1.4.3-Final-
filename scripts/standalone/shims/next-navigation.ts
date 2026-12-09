export function usePathname(): string {
  if (typeof window !== 'undefined') {
    return window.location.pathname || '/';
  }
  return '/';
}

export function useRouter() {
  return {
    push: (_href: string) => undefined,
    replace: (_href: string) => undefined,
    refresh: () => undefined,
    back: () => {
      if (typeof window !== 'undefined') {
        window.history.back();
      }
    },
    forward: () => {
      if (typeof window !== 'undefined') {
        window.history.forward();
      }
    },
    prefetch: async (_href: string) => undefined,
  };
}

export function redirect(_url: string): never {
  throw new Error('redirect() is not used in standalone client mode');
}

export function notFound(): never {
  throw new Error('notFound() is not used in standalone client mode');
}
