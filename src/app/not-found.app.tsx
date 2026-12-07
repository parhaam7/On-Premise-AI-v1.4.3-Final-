import Link from 'next/link';
import { BrandMark } from '@ds/index.ts';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--apple-canvas)] px-4 py-12">
      <div className="apple-glass-popover w-full max-w-md rounded-[26px] p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center overflow-hidden rounded-[14px] border border-[var(--apple-separator-strong)] bg-white shadow-[0_2px_10px_rgba(15,23,42,0.08)]">
          <BrandMark size="lg" className="h-12 w-12" />
        </div>
        <p className="font-mono text-xs font-semibold tracking-wider text-[var(--apple-blue)]">
          404 · NOT FOUND
        </p>
        <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-[var(--apple-text)]">
          Resource not found
        </h1>
        <p className="mt-2 text-sm text-[var(--apple-text-secondary)]">
          The page, rule, model, or user record you requested does not exist or has been removed.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link href="/" className="m3-btn-filled inline-flex items-center px-5 py-2.5 text-sm">
            Back to Workspace
          </Link>
          <Link href="/login" className="m3-btn-outlined inline-flex items-center px-4 py-2.5 text-sm">
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
