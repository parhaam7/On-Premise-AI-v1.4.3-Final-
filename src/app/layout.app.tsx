import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans, Vazirmatn } from 'next/font/google';
import { dehydrate, QueryClient } from '@tanstack/react-query';
import { publicEnv } from '@core/index.ts';
import { getServerUiPreferences } from '@core/server.ts';
import { workspaceKeys } from '@features/workspace';
import { getServerAuthContext } from '@features/workspace/server.ts';
import { AppProviders } from './providers/AppProviders.tsx';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const siteName = 'On Premise AI v1.3';
const siteTitle = 'On Premise AI v1.3 — Enterprise AI Control Plane';
const siteDescription =
  'Self-hosted enterprise AI gateway and governance control plane for rules, models, users, API keys, usage analytics, and audit logs.';

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
  title: {
    default: siteTitle,
    template: `%s · ${siteName}`,
  },
  description: siteDescription,
  applicationName: siteName,
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    type: 'website',
    siteName,
    title: siteTitle,
    description: siteDescription,
  },
  twitter: {
    card: 'summary',
    title: siteTitle,
    description: siteDescription,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F2F4F8' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0C10' },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [prefs, auth] = await Promise.all([getServerUiPreferences(), getServerAuthContext()]);

  const queryClient = new QueryClient();
  queryClient.setQueryData(workspaceKeys.snapshot(), auth.sanitizedSnapshot);
  const dehydratedState = dehydrate(queryClient);

  const htmlClassName = [
    plusJakartaSans.variable,
    vazirmatn.variable,
    jetbrainsMono.variable,
    prefs.theme === 'dark' ? 'dark' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <html
      lang={prefs.lang}
      dir={prefs.lang === 'fa' ? 'rtl' : 'ltr'}
      className={htmlClassName}
      suppressHydrationWarning
    >
      <body className="antialiased selection:bg-[var(--apple-blue-tint)] selection:text-[var(--apple-text)]">
        <AppProviders
          dehydratedState={dehydratedState}
          initialSnapshot={auth.sanitizedSnapshot}
          initialServerNow={auth.serverNow}
          initialUserId={auth.currentUser?.id ?? null}
          initialLang={prefs.lang}
          initialTheme={prefs.theme}
          initialLatinDigits={prefs.latinDigits}
          useNextRouter
          syncServerSession
        >
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
