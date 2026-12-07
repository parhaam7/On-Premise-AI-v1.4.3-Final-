'use client';

import React from 'react';
import { logger } from '../observability/logger.ts';
import { normalizeUnknownError, type AppError } from './AppError.ts';

export interface ErrorBoundaryFallbackProps {
  error: AppError;
  reset: () => void;
}

export interface ErrorBoundaryProps {
  scope?: string;
  resetKeys?: ReadonlyArray<unknown>;
  fallback?: (props: ErrorBoundaryFallbackProps) => React.ReactNode;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  error: AppError | null;
}

function haveResetKeysChanged(
  prevKeys: ReadonlyArray<unknown> | undefined,
  nextKeys: ReadonlyArray<unknown> | undefined
): boolean {
  if (!prevKeys && !nextKeys) return false;
  if (!prevKeys || !nextKeys || prevKeys.length !== nextKeys.length) return true;
  return prevKeys.some((item, index) => !Object.is(item, nextKeys[index]));
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error: normalizeUnknownError(error) };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    const normalized = normalizeUnknownError(error);
    logger.error('react.error_boundary', {
      scope: this.props.scope ?? 'global',
      code: normalized.code,
      message: normalized.message,
      componentStack: info.componentStack,
    });
  }

  override componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.error && haveResetKeysChanged(prevProps.resetKeys, this.props.resetKeys)) {
      this.setState({ error: null });
    }
  }

  private handleReset = (): void => {
    this.setState({ error: null });
  };

  override render(): React.ReactNode {
    if (this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback({ error: this.state.error, reset: this.handleReset });
      }
      return (
        <div
          role="alert"
          className="m3-card mx-auto my-8 max-w-lg p-6 text-center space-y-3"
        >
          <h2 className="font-display text-base font-semibold text-[var(--apple-text)]">
            Something went wrong
          </h2>
          <p className="text-xs leading-relaxed text-[var(--apple-text-secondary)]">
            {this.state.error.message}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={this.handleReset}
              className="m3-btn-filled text-xs"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
