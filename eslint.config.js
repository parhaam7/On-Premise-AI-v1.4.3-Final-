import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import globals from 'globals';

const eslintConfig = [
  {
    ignores: [
      '.next/**',
      'out/**',
      'dist/**',
      'node_modules/**',
      'public/**',
      '.playwright-cli/**',
      '.aistudio/**',
      'scripts/**',
      'next-env.d.ts',
      'eslint.config.js',
    ],
  },
  ...nextVitals,
  ...nextTs,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.es2022,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'jsx-a11y/label-has-associated-control': ['error', { assert: 'either', depth: 3 }],
    },
  },
  // Boundary Rule 1: @shared must have ZERO dependencies on upper layers or server-only modules
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@app/*',
                '@pages/*',
                '@features/*',
                '@ds/*',
                '@core/*',
                '**/app/**',
                '**/pages/**',
                '**/features/**',
                '**/design-system/**',
                '**/core/**',
                'server-only',
                'next/headers',
              ],
              message: '@shared must remain strictly generic with zero dependencies on upper layers or server APIs.',
            },
          ],
        },
      ],
    },
  },
  // Boundary Rule 2: @core must NEVER import @ds, @features, @pages, or @app
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@app/*',
                '@pages/*',
                '@features/*',
                '@ds/*',
                '**/app/**',
                '**/pages/**',
                '**/features/**',
                '**/design-system/**',
              ],
              message: '@core infrastructure must not depend on UI, features, pages, or app.',
            },
          ],
        },
      ],
    },
  },
  // Boundary Rule 3: @ds (design-system) must NEVER import @features, @pages, @app, or server-only modules
  {
    files: ['src/design-system/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@app/*',
                '@pages/*',
                '@features/*',
                '@core/server*',
                '**/app/**',
                '**/pages/**',
                '**/features/**',
                'server-only',
                'next/headers',
              ],
              message: '@ds design-system primitives must have zero domain or server-only knowledge.',
            },
          ],
        },
      ],
    },
  },
  // Boundary Rule 4: @features must NEVER import @pages, @app, or deep-import other features
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@app/*', '@pages/*', '**/app/**', '**/pages/**'],
              message: 'Features must not depend on @pages or @app.',
            },
            {
              group: ['@features/*/*', '!@features/workspace/server.ts'],
              message: 'Import cross-feature symbols only from the feature public index (@features/<domain>).',
            },
          ],
        },
      ],
    },
  },
  // Boundary Rule 5: @pages (client views) must NEVER import @app, server-only modules, or deep-import feature internals
  {
    files: ['src/pages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@app/*', '**/app/**'],
              message: 'Pages must not import from @app.',
            },
            {
              group: ['@features/*/*', '**/features/*/*'],
              message: 'Pages must import features exclusively through their public index (@features/<domain>).',
            },
            {
              group: ['@core/server*', '**/core/server*', 'server-only', 'next/headers'],
              message: 'Client pages must never import server-only modules.',
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
