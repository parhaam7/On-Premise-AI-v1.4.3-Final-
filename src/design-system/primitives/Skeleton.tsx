import React from 'react';
import { cn } from '@shared/index.ts';

export interface SkeletonBlockProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
}

export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({ className, ref, ...rest }) => (
  <div
    ref={ref}
    aria-hidden="true"
    className={cn('animate-pulse rounded-[12px] bg-[var(--apple-fill-tertiary)]', className)}
    {...rest}
  />
);

export interface PageSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  ref?: React.Ref<HTMLDivElement>;
}

export const PageSkeleton: React.FC<PageSkeletonProps> = ({
  label = 'Loading workspace...',
  className,
  ref,
  ...rest
}) => (
  <div
    ref={ref}
    role="status"
    aria-busy="true"
    aria-label={label}
    className={cn('space-y-6', className)}
    {...rest}
  >
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-80 max-w-full" />
      </div>
      <div className="flex gap-2">
        <SkeletonBlock className="h-9 w-28 rounded-full" />
        <SkeletonBlock className="h-9 w-28 rounded-full" />
      </div>
    </div>
    <div className="m3-card grid divide-y divide-[var(--apple-separator)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="space-y-2.5 p-5">
          <SkeletonBlock className="h-3.5 w-24" />
          <SkeletonBlock className="h-7 w-32" />
          <SkeletonBlock className="h-3 w-36" />
        </div>
      ))}
    </div>
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="m3-card space-y-3 p-5 lg:col-span-7">
        <SkeletonBlock className="h-5 w-48" />
        {[0, 1, 2, 3].map((i) => (
          <SkeletonBlock key={i} className="h-12 w-full" />
        ))}
      </div>
      <div className="m3-card space-y-3 p-5 lg:col-span-5">
        <SkeletonBlock className="h-5 w-36" />
        {[0, 1, 2, 3].map((i) => (
          <SkeletonBlock key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  </div>
);
