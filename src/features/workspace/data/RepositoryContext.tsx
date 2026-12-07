'use client';

import React, { createContext, useContext } from 'react';
import type { AppRepositories } from './repositories.ts';
import type { MockWorkspaceStore } from './mockStore.ts';

export interface RepositoryContextValue {
  repositories: AppRepositories;
  mockStore: MockWorkspaceStore | null;
}

const RepositoryContext = createContext<RepositoryContextValue | null>(null);

export const RepositoryProvider: React.FC<{
  value: RepositoryContextValue;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <RepositoryContext.Provider value={value}>{children}</RepositoryContext.Provider>
);

export function useRepositories(): AppRepositories {
  const ctx = useContext(RepositoryContext);
  if (!ctx) {
    throw new Error('useRepositories must be used inside RepositoryProvider');
  }
  return ctx.repositories;
}

export function useMockStore(): MockWorkspaceStore | null {
  const ctx = useContext(RepositoryContext);
  if (!ctx) {
    throw new Error('useMockStore must be used inside RepositoryProvider');
  }
  return ctx.mockStore;
}
