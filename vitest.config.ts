import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@app': path.resolve(rootDir, 'src/app'),
      '@ds': path.resolve(rootDir, 'src/design-system'),
      '@core': path.resolve(rootDir, 'src/core'),
      '@features': path.resolve(rootDir, 'src/features'),
      '@pages': path.resolve(rootDir, 'src/pages'),
      '@shared': path.resolve(rootDir, 'src/shared'),
      'server-only': path.resolve(rootDir, 'src/test/serverOnlyStub.ts'),
      '@': path.resolve(rootDir, '.'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
});
