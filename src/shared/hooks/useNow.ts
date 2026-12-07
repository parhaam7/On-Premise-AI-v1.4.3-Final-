'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

const ServerTimeContext = createContext<number | null>(null);

export const ServerTimeProvider: React.FC<{
  initialNow: number;
  children: React.ReactNode;
}> = ({ initialNow, children }) =>
  React.createElement(ServerTimeContext.Provider, { value: initialNow }, children);

/**
 * Hydration-deterministic React hook returning a stable epoch timestamp (ms).
 * Reads `ServerTimeProvider` (seeded on SSR) so initial server HTML and initial
 * client hydration render identically before live ticking begins in useEffect.
 */
export function useNow(refreshIntervalMs = 60_000, initialNow?: number): number {
  const ctxNow = useContext(ServerTimeContext);
  const [now, setNow] = useState<number>(() => initialNow ?? ctxNow ?? Date.now());

  useEffect(() => {
    if (refreshIntervalMs <= 0) return;
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, refreshIntervalMs);
    return () => window.clearInterval(timer);
  }, [refreshIntervalMs]);

  return now;
}
