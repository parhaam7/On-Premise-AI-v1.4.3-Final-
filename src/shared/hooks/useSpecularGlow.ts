'use client';

import { useEffect } from 'react';
import { isHTMLElement } from '../utils/typeGuards.ts';

const INTERACTIVE_GLOW_SELECTOR =
  '.m3-btn-filled, .m3-btn-tonal, .m3-btn-outlined, .apple-toolbar-btn, .apple-nav-item, .apple-interactive-glow, .m3-card-interactive, .apple-chip';

/**
 * Lightweight passive pointer tracker feeding cursor-local coordinates
 * (--apple-glow-x / --apple-glow-y) to hovered Liquid Glass interactive surfaces.
 * StrictMode-safe with deterministic cleanup.
 */
export function useSpecularPointerGlow(): void {
  useEffect(() => {
    let rafId = 0;
    let lastEvent: PointerEvent | null = null;

    const flush = () => {
      rafId = 0;
      const ev = lastEvent;
      if (!ev || !(ev.target instanceof Element)) return;
      const matched = ev.target.closest(INTERACTIVE_GLOW_SELECTOR);
      if (!isHTMLElement(matched)) return;
      const rect = matched.getBoundingClientRect();
      matched.style.setProperty('--apple-glow-x', `${(ev.clientX - rect.left).toFixed(1)}px`);
      matched.style.setProperty('--apple-glow-y', `${(ev.clientY - rect.top).toFixed(1)}px`);
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') return;
      lastEvent = ev;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);
}
