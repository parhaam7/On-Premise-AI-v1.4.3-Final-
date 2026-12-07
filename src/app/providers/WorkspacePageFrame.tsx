import { WorkspaceShell } from '@features/workspace';
import { WorkspaceAuthOverlay } from './WorkspaceAuthOverlay.tsx';

/**
 * Shared Server Component wrapper for authenticated workspace routes.
 * Keeps WorkspaceShell and route ErrorBoundary cleanly separated from /login.
 */
export function WorkspacePageFrame({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceShell>
      <WorkspaceAuthOverlay>{children}</WorkspaceAuthOverlay>
    </WorkspaceShell>
  );
}
