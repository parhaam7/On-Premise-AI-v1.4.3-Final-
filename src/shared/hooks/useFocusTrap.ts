'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { isHTMLElement } from '../utils/typeGuards.ts';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (node): node is HTMLElement =>
      isHTMLElement(node) &&
      !node.hasAttribute('disabled') &&
      node.getAttribute('aria-hidden') !== 'true'
  );
}

export interface UseFocusTrapOptions {
  open: boolean;
  containerRef: RefObject<HTMLElement | null>;
  onEscape: () => void;
}

/**
 * WCAG 2.2 AA modal/drawer focus management:
 * - Saves trigger focus and restores it on close.
 * - Moves initial focus inside the open dialog surface.
 * - Cycles Tab / Shift+Tab strictly within focusable descendants.
 * - Dismisses on Escape without leaking to underlying surfaces.
 */
export function useFocusTrap({ open, containerRef, onEscape }: UseFocusTrapOptions): void {
  const onEscapeRef = useRef(onEscape);
  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!open) return;

    const previousFocus = isHTMLElement(document.activeElement) ? document.activeElement : null;
    const container = containerRef.current;

    if (container && !container.contains(document.activeElement)) {
      const focusables = getFocusableElements(container);
      const firstTarget = focusables[0] ?? container;
      firstTarget.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onEscapeRef.current();
        return;
      }

      if (event.key !== 'Tab' || !containerRef.current) {
        return;
      }

      const focusables = getFocusableElements(containerRef.current);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (!first || !last) {
        event.preventDefault();
        containerRef.current.focus();
        return;
      }

      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !containerRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !containerRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [open, containerRef]);
}
