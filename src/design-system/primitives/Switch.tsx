'use client';

import React from 'react';
import { cn } from '@shared/index.ts';

export interface SwitchProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  ref?: React.Ref<HTMLButtonElement>;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  size = 'md',
  className,
  onClick,
  ref,
  ...rest
}) => {
  const isSm = size === 'sm';
  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
        if (!disabled) onChange(!checked);
      }}
      className={cn(
        'group relative inline-flex shrink-0 cursor-pointer items-center overflow-hidden rounded-full p-[2px] transition-all duration-250 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-[1.06] hover:brightness-105 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-[var(--apple-blue)] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100',
        isSm ? 'h-[22px] w-[38px]' : 'h-[26px] w-[44px]',
        checked
          ? 'bg-[var(--apple-green-solid)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]'
          : 'bg-[var(--apple-fill-secondary)] shadow-[inset_0_1px_1px_rgba(0,0,0,0.12)]',
        className
      )}
      {...rest}
    >
      <span
        className={cn(
          'pointer-events-none block rounded-full bg-white transition-transform duration-280 ease-[cubic-bezier(0.34,1.45,0.64,1)] group-active:scale-x-[1.12]',
          isSm ? 'h-[18px] w-[18px]' : 'h-[22px] w-[22px]',
          checked
            ? isSm
              ? 'ltr:translate-x-[16px] rtl:-translate-x-[16px]'
              : 'ltr:translate-x-[18px] rtl:-translate-x-[18px]'
            : 'translate-x-0'
        )}
      />
    </button>
  );
};
