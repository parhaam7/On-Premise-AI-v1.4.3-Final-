'use client';

import React, { useEffect, useState } from 'react';

export interface AppShellLayoutProps {
  sidebar: React.ReactNode;
  headerStart: React.ReactNode;
  headerEnd: React.ReactNode;
  mobileMenuOpen: boolean;
  onCloseMobileMenu: () => void;
  toastStack?: React.ReactNode;
  children: React.ReactNode;
}

export const AppShellLayout: React.FC<AppShellLayoutProps> = ({
  sidebar,
  headerStart,
  headerEnd,
  mobileMenuOpen,
  onCloseMobileMenu,
  toastStack,
  children,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 4;
      setIsScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobileMenu();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen, onCloseMobileMenu]);

  return (
    <div className="apple-app-canvas flex min-h-screen text-[var(--apple-text)]">
      {/* Detached Desktop Sidebar */}
      <aside className="relative z-20 hidden w-[268px] shrink-0 p-2.5 pe-0 lg:block">
        <div className="apple-sidebar-panel sticky top-2.5 h-[calc(100vh-1.25rem)] overflow-hidden rounded-[22px]">
          {sidebar}
        </div>
      </aside>

      {/* Mobile Floating Glass Navigation Sheet */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex p-2.5 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="apple-backdrop-enter fixed inset-0 bg-black/40 backdrop-blur-[4px]"
            onClick={onCloseMobileMenu}
            aria-hidden="true"
          />
          <div className="apple-glass-popover apple-mobile-drawer-enter relative z-10 h-full w-72 overflow-hidden rounded-[24px]">
            {sidebar}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div
          data-scrolled={isScrolled ? 'true' : 'false'}
          className={`apple-top-header sticky top-0 z-40 px-4 pt-3.5 pb-2.5 sm:px-8 ${
            isScrolled ? 'apple-top-header-scrolled' : ''
          }`}
        >
          <div className="apple-progressive-blur" aria-hidden="true">
            <div className="apple-progressive-blur-layer apple-progressive-blur-1" />
            <div className="apple-progressive-blur-layer apple-progressive-blur-2" />
            <div className="apple-progressive-blur-layer apple-progressive-blur-3" />
            <div className="apple-progressive-blur-layer apple-progressive-blur-4" />
            <div className="apple-progressive-blur-layer apple-progressive-blur-5" />
            <div className="apple-progressive-blur-layer apple-progressive-blur-6" />
            <div className="apple-progressive-blur-tint" />
          </div>
          <header className="relative z-10 mx-auto flex max-w-[1440px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">{headerStart}</div>
            <div className="flex items-center gap-2">{headerEnd}</div>
          </header>
        </div>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-3 pb-8 sm:px-8 sm:pt-4 sm:pb-10">
          {children}
        </main>
      </div>

      {toastStack}
    </div>
  );
};
