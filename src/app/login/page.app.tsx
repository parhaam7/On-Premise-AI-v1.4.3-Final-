import type { Metadata } from 'next';
import { AuthPage } from '@pages/AuthPage.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to the On Premise AI enterprise control plane via SSO or organization credentials.',
};

export default function LoginPage() {
  return (
    <div className="apple-page-enter">
      <AuthPage />
    </div>
  );
}
