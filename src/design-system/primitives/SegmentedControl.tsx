'use client';

import React, { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@shared/index.ts';

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
}

export interface SegmentedControlProps<T extends string>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (next: T) => void;
  ariaLabel?: string;
  size?: 'sm' | 'md' | 'toolbar';
  fullWidth?: boolean;
  ref?: React.Ref<HTMLDivElement>;
}

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null): void {
  if (!ref) return;
  if (typeof ref === 'function') {
    ref(value);
  } else {
    ref.current = value;
  }
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  fullWidth = false,
  className,
  ref,
  ...rest
}: SegmentedControlProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const container = containerRef.current;
      const activeBtn = btnRefs.current[value];
      if (!container || !activeBtn) return;
      const cRect = container.getBoundingClientRect();
      const bRect = activeBtn.getBoundingClientRect();
      setIndicator({
        left: bRect.left - cRect.left + container.scrollLeft,
        width: bRect.width,
        ready: true,
      });
    };

    updateIndicator();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateIndicator) : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);
    window.addEventListener('resize', updateIndicator);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateIndicator);
    };
  }, [value, options.length, fullWidth, size]);

  const handleSegmentKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (options.length <= 1) return;
    const isRtl =
      typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      nextIndex = isRtl
        ? (index - 1 + options.length) % options.length
        : (index + 1) % options.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = isRtl
        ? (index + 1) % options.length
        : (index - 1 + options.length) % options.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = options.length - 1;
    }

    if (nextIndex === null) return;
    const nextOption = options[nextIndex];
    if (!nextOption) return;
    event.preventDefault();
    onChange(nextOption.id);
    btnRefs.current[nextOption.id]?.focus();
  };

  const isToolbar = size === 'toolbar';

  return (
    <div
      ref={(node) => {
        containerRef.current = node;
        assignRef(ref, node);
      }}
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'no-scrollbar relative max-w-full items-center gap-0.5 overflow-x-auto overflow-y-hidden rounded-full',
        isToolbar
          ? 'apple-glass-pill h-10 p-[3px]'
          : 'border border-[var(--apple-separator)] bg-[var(--apple-fill-quaternary)] p-[3px]',
        fullWidth ? 'flex w-full' : 'inline-flex',
        className
      )}
      {...rest}
    >
      {indicator.ready && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[3px] bottom-[3px] left-0 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] transition-[transform,width] duration-300 ease-[cubic-bezier(0.34,1.35,0.64,1)] dark:border-white/12 dark:bg-[#2F323A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
          style={{
            transform: `translateX(${indicator.left}px)`,
            width: `${indicator.width}px`,
          }}
        />
      )}
      {options.map((opt, index) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              btnRefs.current[opt.id] = el;
            }}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            onKeyDown={(e) => handleSegmentKeyDown(e, index)}
            className={cn(
              'relative z-10 inline-flex items-center justify-center whitespace-nowrap rounded-full transition-all duration-200 hover:scale-[1.03] active:scale-[0.96]',
              fullWidth ? 'flex-1' : 'shrink-0',
              isToolbar
                ? 'h-8 px-3.5 text-xs'
                : size === 'sm'
                ? 'px-3 py-1 text-xs'
                : 'px-3.5 py-1.5 text-xs sm:text-[13px]',
              active
                ? 'font-semibold text-[var(--apple-text)]'
                : 'font-medium text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)]'
            )}
          >
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
