import React from 'react';
import Image from 'next/image';
import { cn } from '@shared/index.ts';

export interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<BrandMarkProps['size']>, { box: string; px: number }> = {
  sm: { box: 'h-6 w-6', px: 24 },
  md: { box: 'h-9 w-9', px: 36 },
  lg: { box: 'h-11 w-11', px: 44 },
};

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'md', className }) => {
  const dims = SIZE_MAP[size];
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white',
        dims.box,
        className
      )}
    >
      <Image
        src="/assets/aistudio/image_39b19b60.png"
        alt="Dide Negar AI Management"
        width={dims.px}
        height={dims.px}
        referrerPolicy="no-referrer"
        priority
        className="h-full w-full scale-[1.22] object-contain"
      />
    </span>
  );
};
