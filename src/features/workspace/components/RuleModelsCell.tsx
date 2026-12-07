'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, X } from 'lucide-react';
import { isNode } from '@shared/index.ts';
import { useWorkspace } from '../hooks/WorkspaceContext.tsx';
import { formatNum } from '../domain/i18n.ts';

export interface RuleModelsCellProps {
  models: string[];
  patterns?: string[];
  ruleName: string;
  /** Renders a single ultra-clean line (lead model + interactive +N trigger) for condensed tables */
  condensed?: boolean;
}

/**
 * Calm typographic models summary for the Rules table.
 * Eliminates boxed pill-chip clutter while keeping 100% of models, wildcard
 * patterns, one-click copy, and full list inspection via a Liquid Glass portal popover.
 */
export const RuleModelsCell: React.FC<RuleModelsCellProps> = ({
  models,
  patterns = [],
  ruleName,
  condensed = false,
}) => {
  const { copyToClipboard, tr, lang, latinDigits } = useWorkspace();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number; placeAbove: boolean }>({
    top: 0,
    left: 0,
    placeAbove: false,
  });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const handleCopy = (id: string) => {
    copyToClipboard(id);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1400);
  };

  useLayoutEffect(() => {
    if (!popoverOpen || !triggerRef.current) return;
    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const popoverWidth = 288;
      const estimatedHeight = 240;
      const spaceBelow = window.innerHeight - rect.bottom;
      const placeAbove = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
      const clampedLeft = Math.max(
        12,
        Math.min(rect.left, window.innerWidth - popoverWidth - 12)
      );
      setPopoverPos({
        top: placeAbove ? rect.top - 8 : rect.bottom + 8,
        left: clampedLeft,
        placeAbove,
      });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [popoverOpen]);

  useEffect(() => {
    if (!popoverOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target;
      if (
        isNode(target) &&
        (popoverRef.current?.contains(target) || triggerRef.current?.contains(target))
      ) {
        return;
      }
      setPopoverOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopoverOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [popoverOpen]);

  if (!models.length && !patterns.length) {
    return (
      <span className="text-xs text-[var(--apple-text-muted)]">
        {tr('No models', 'بدون مدل')}
      </span>
    );
  }

  const primaryModel = models[0] ?? null;
  const secondaryModel = models[1] ?? null;
  const hiddenCount = Math.max(0, models.length - 2);
  const firstPattern = patterns[0] ?? null;
  const extraPatternCount = Math.max(0, patterns.length - 1);
  const totalHidden = hiddenCount + extraPatternCount;

  const renderInlineCopyBtn = (
    id: string,
    variant: 'primary' | 'secondary' | 'pattern'
  ) => {
    const isCopied = copiedId === id;
    const styleClass =
      variant === 'primary'
        ? 'font-mono text-[12px] font-medium text-[var(--apple-text)] hover:text-[var(--apple-blue)]'
        : variant === 'pattern'
        ? 'font-mono text-[11px] font-medium text-[var(--apple-indigo)] hover:underline dark:text-[#9FA8FF]'
        : 'font-mono text-[11px] text-[var(--apple-text-secondary)] hover:text-[var(--apple-blue)]';

    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleCopy(id);
        }}
        title={tr(`Click to copy ${id}`, `برای کپی ${id} کلیک کنید`)}
        className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded text-start transition-colors ltr-isolate ${styleClass}`}
      >
        <span className="truncate">{id}</span>
        {isCopied && <Check className="h-3 w-3 shrink-0 text-[var(--apple-green)]" />}
      </button>
    );
  };

  const totalEntries = models.length + patterns.length;
  const condensedExtra = Math.max(0, totalEntries - 1);

  if (condensed) {
    return (
      <div className="flex min-w-0 items-center gap-1.5">
        <div className="min-w-0 truncate">
          {primaryModel
            ? renderInlineCopyBtn(primaryModel, 'primary')
            : firstPattern
            ? renderInlineCopyBtn(firstPattern, 'pattern')
            : null}
        </div>

        {condensedExtra > 0 && (
          <button
            ref={triggerRef}
            type="button"
            aria-expanded={popoverOpen}
            aria-label={tr(
              `Show all ${totalEntries} models in ${ruleName}`,
              `نمایش همه ${formatNum(totalEntries, lang, latinDigits)} مدل در ${ruleName}`
            )}
            onClick={(e) => {
              e.stopPropagation();
              setPopoverOpen((v) => !v);
            }}
            className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-semibold leading-none tabular-nums transition-colors ${
              popoverOpen
                ? 'bg-[var(--apple-blue-tint)] text-[var(--apple-blue)]'
                : 'bg-[var(--apple-fill-tertiary)] text-[var(--apple-text-secondary)] hover:bg-[var(--apple-blue-tint)] hover:text-[var(--apple-blue)]'
            }`}
          >
            +{formatNum(condensedExtra, lang, latinDigits)}
          </button>
        )}

        {/* Unclipped Liquid Glass Portal Popover for full model inspection & copy */}
        {popoverOpen &&
          typeof document !== 'undefined' &&
          createPortal(
            <div role="presentation" onClick={(e) => e.stopPropagation()}>
              <div
                ref={popoverRef}
                role="dialog"
                aria-label={tr(`Models in ${ruleName}`, `مدل‌های ${ruleName}`)}
                style={{
                  position: 'fixed',
                  top: popoverPos.top,
                  left: popoverPos.left,
                  transform: popoverPos.placeAbove ? 'translateY(-100%)' : undefined,
                }}
                className="apple-glass-popover apple-popover-enter z-50 w-72 rounded-[18px] p-3"
              >
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[var(--apple-text)]">
                    {ruleName}
                  </div>
                  <div className="text-[11px] text-[var(--apple-text-muted)] tabular-nums">
                    {formatNum(models.length, lang, latinDigits)}{' '}
                    {tr('models', 'مدل')}
                    {patterns.length > 0
                      ? ` · ${formatNum(patterns.length, lang, latinDigits)} ${tr(
                          'pattern',
                          'الگو'
                        )}`
                      : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPopoverOpen(false)}
                  aria-label={tr('Close', 'بستن')}
                  className="m3-icon-btn h-6 w-6 shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="max-h-72 space-y-0.5 overflow-y-auto pe-0.5">
                {models.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleCopy(id)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start font-mono text-[11.5px] text-[var(--apple-text)] transition-colors hover:bg-[var(--apple-fill-quaternary)] ltr-isolate"
                  >
                    <span className="truncate">{id}</span>
                    {copiedId === id ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[var(--apple-green)]" />
                    ) : (
                      <Copy className="h-3 w-3 shrink-0 text-[var(--apple-text-muted)]" />
                    )}
                  </button>
                ))}

                {patterns.length > 0 && (
                  <div className="mt-1.5 border-t border-[var(--apple-separator)] pt-1.5">
                    <div className="mb-1 px-2 text-[10.5px] font-medium text-[var(--apple-text-muted)]">
                      {tr('Wildcard Patterns', 'الگوهای مدل')}
                    </div>
                    {patterns.map((p) => (
                      <button
                        key={`pat-${p}`}
                        type="button"
                        onClick={() => handleCopy(p)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start font-mono text-[11.5px] font-medium text-[var(--apple-indigo)] transition-colors hover:bg-[var(--apple-fill-quaternary)] dark:text-[#9FA8FF] ltr-isolate"
                      >
                        <span className="truncate">{p}</span>
                        {copiedId === p ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--apple-green)]" />
                        ) : (
                          <Copy className="h-3 w-3 shrink-0 opacity-60" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-0.5">
      {/* Line 1: Lead model (or lead wildcard pattern if no concrete model) */}
      <div className="flex min-w-0 items-center">
        {primaryModel
          ? renderInlineCopyBtn(primaryModel, 'primary')
          : firstPattern
          ? renderInlineCopyBtn(firstPattern, 'pattern')
          : null}
      </div>

      {/* Line 2: Secondary model, wildcard pattern, and +N popover trigger */}
      {(secondaryModel || (primaryModel && firstPattern) || totalHidden > 0) && (
        <div className="flex min-w-0 items-center gap-1 text-[11px] text-[var(--apple-text-muted)]">
          {secondaryModel && (
            <div className="min-w-0 truncate">
              {renderInlineCopyBtn(secondaryModel, 'secondary')}
            </div>
          )}

          {primaryModel && firstPattern && (
            <>
              {secondaryModel && (
                <span aria-hidden="true" className="shrink-0 text-[var(--apple-text-muted)]/60">
                  ·
                </span>
              )}
              <div className="shrink-0">
                {renderInlineCopyBtn(firstPattern, 'pattern')}
              </div>
            </>
          )}

          {totalHidden > 0 && (
            <button
              ref={triggerRef}
              type="button"
              aria-expanded={popoverOpen}
              aria-label={tr(
                `Show all ${models.length + patterns.length} models in ${ruleName}`,
                `نمایش همه ${formatNum(models.length + patterns.length, lang, latinDigits)} مدل در ${ruleName}`
              )}
              onClick={(e) => {
                e.stopPropagation();
                setPopoverOpen((v) => !v);
              }}
              className={`ms-0.5 shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none tabular-nums transition-colors ${
                popoverOpen
                  ? 'bg-[var(--apple-blue-tint)] text-[var(--apple-blue)]'
                  : 'bg-[var(--apple-fill-tertiary)] text-[var(--apple-text-secondary)] hover:bg-[var(--apple-blue-tint)] hover:text-[var(--apple-blue)]'
              }`}
            >
              +{formatNum(totalHidden, lang, latinDigits)}
            </button>
          )}
        </div>
      )}

      {/* Unclipped Liquid Glass Portal Popover for full model inspection & copy */}
      {popoverOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div role="presentation" onClick={(e) => e.stopPropagation()}>
            <div
              ref={popoverRef}
              role="dialog"
              aria-label={tr(`Models in ${ruleName}`, `مدل‌های ${ruleName}`)}
              style={{
                position: 'fixed',
                top: popoverPos.top,
                left: popoverPos.left,
                transform: popoverPos.placeAbove ? 'translateY(-100%)' : undefined,
              }}
              className="apple-glass-popover apple-popover-enter z-50 w-72 rounded-[18px] p-3"
            >
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[var(--apple-text)]">
                  {ruleName}
                </div>
                <div className="text-[11px] text-[var(--apple-text-muted)] tabular-nums">
                  {formatNum(models.length, lang, latinDigits)}{' '}
                  {tr('models', 'مدل')}
                  {patterns.length > 0
                    ? ` · ${formatNum(patterns.length, lang, latinDigits)} ${tr(
                        'pattern',
                        'الگو'
                      )}`
                    : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPopoverOpen(false)}
                aria-label={tr('Close', 'بستن')}
                className="m3-icon-btn h-6 w-6 shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="max-h-72 space-y-0.5 overflow-y-auto pe-0.5">
              {models.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleCopy(id)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start font-mono text-[11.5px] text-[var(--apple-text)] transition-colors hover:bg-[var(--apple-fill-quaternary)] ltr-isolate"
                >
                  <span className="truncate">{id}</span>
                  {copiedId === id ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--apple-green)]" />
                  ) : (
                    <Copy className="h-3 w-3 shrink-0 text-[var(--apple-text-muted)]" />
                  )}
                </button>
              ))}

              {patterns.length > 0 && (
                <div className="mt-1.5 border-t border-[var(--apple-separator)] pt-1.5">
                  <div className="mb-1 px-2 text-[10.5px] font-medium text-[var(--apple-text-muted)]">
                    {tr('Wildcard Patterns', 'الگوهای مدل')}
                  </div>
                  {patterns.map((p) => (
                    <button
                      key={`pat-${p}`}
                      type="button"
                      onClick={() => handleCopy(p)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start font-mono text-[11.5px] font-medium text-[var(--apple-indigo)] transition-colors hover:bg-[var(--apple-fill-quaternary)] dark:text-[#9FA8FF] ltr-isolate"
                    >
                      <span className="truncate">{p}</span>
                      {copiedId === p ? (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[var(--apple-green)]" />
                      ) : (
                        <Copy className="h-3 w-3 shrink-0 opacity-60" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
