import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
  {
    key: 'Content-Security-Policy',
    value:
      "frame-ancestors 'self' https://aistudio.google.com https://*.aistudio.google.com https://*.run.app",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  pageExtensions: ['app.tsx', 'app.ts'],
  output: process.env.NEXT_OUTPUT_STANDALONE === 'true' ? 'standalone' : undefined,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      // Canonical permanent path aliases (HTTP 308)
      {
        source: '/dashboard',
        destination: '/',
        permanent: true,
      },
      {
        source: '/rules',
        destination: '/roles',
        permanent: true,
      },
      {
        source: '/rules/:id',
        destination: '/roles/:id',
        permanent: true,
      },
      {
        source: '/auth',
        destination: '/login',
        permanent: true,
      },
      {
        source: '/account',
        destination: '/profile',
        permanent: true,
      },
      // Legacy Vite SPA query-param URLs -> canonical App Router paths (HTTP 307 before streaming)
      {
        source: '/',
        has: [
          { type: 'query', key: 'page', value: 'role-detail' },
          { type: 'query', key: 'id', value: '(?<id>[a-zA-Z0-9._:-]+)' },
        ],
        destination: '/roles/:id',
        permanent: false,
      },
      {
        source: '/',
        has: [
          { type: 'query', key: 'page', value: 'role-wizard' },
          { type: 'query', key: 'id', value: '(?<id>[a-zA-Z0-9._:-]+)' },
        ],
        destination: '/roles/:id/edit',
        permanent: false,
      },
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: 'role-wizard' }],
        destination: '/roles/new',
        permanent: false,
      },
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: 'roles' }],
        destination: '/roles',
        permanent: false,
      },
      {
        source: '/',
        has: [
          { type: 'query', key: 'page', value: 'model-detail' },
          { type: 'query', key: 'id', value: '(?<id>[a-zA-Z0-9._:-]+)' },
        ],
        destination: '/models/:id',
        permanent: false,
      },
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: 'models' }],
        destination: '/models',
        permanent: false,
      },
      {
        source: '/',
        has: [
          { type: 'query', key: 'page', value: 'user-detail' },
          { type: 'query', key: 'id', value: '(?<id>[a-zA-Z0-9._:-]+)' },
        ],
        destination: '/users/:id',
        permanent: false,
      },
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: 'users' }],
        destination: '/users',
        permanent: false,
      },
      {
        source: '/',
        has: [
          { type: 'query', key: 'page', value: 'usage' },
          { type: 'query', key: 'id', value: '(?<id>[a-zA-Z0-9._:-]+)' },
        ],
        destination: '/usage?id=:id',
        permanent: false,
      },
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: 'usage' }],
        destination: '/usage',
        permanent: false,
      },
      {
        source: '/',
        has: [
          { type: 'query', key: 'page', value: 'keys' },
          { type: 'query', key: 'tab', value: '(?<tab>[a-zA-Z0-9_-]+)' },
        ],
        destination: '/keys?tab=:tab',
        permanent: false,
      },
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: 'keys' }],
        destination: '/keys',
        permanent: false,
      },
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: 'my-rules' }],
        destination: '/my-rules',
        permanent: false,
      },
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: 'my-models' }],
        destination: '/my-models',
        permanent: false,
      },
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: 'audit' }],
        destination: '/audit',
        permanent: false,
      },
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: 'settings' }],
        destination: '/settings',
        permanent: false,
      },
      {
        source: '/',
        has: [{ type: 'query', key: 'page', value: 'profile' }],
        destination: '/profile',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
