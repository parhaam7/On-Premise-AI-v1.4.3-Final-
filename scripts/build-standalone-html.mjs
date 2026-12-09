import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { build } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const logoPublicPath = '/assets/aistudio/image_39b19b60.png';
const logoDiskPath = path.join(rootDir, 'public', logoPublicPath);
const outputHtmlPath = path.join(rootDir, 'public', 'dide-negar-ai-v1.4.3.html');

function toBase64DataUri(filePath, mimeType) {
  const bytes = fs.readFileSync(filePath);
  return `data:${mimeType};base64,${bytes.toString('base64')}`;
}

process.env.NODE_ENV = 'production';

async function main() {
  const inlineAssets = {
    [logoPublicPath]: toBase64DataUri(logoDiskPath, 'image/png'),
  };

  const tempOutDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dide-negar-standalone-'));

  try {
    await build({
      configFile: false,
      mode: 'production',
      root: rootDir,
      logLevel: 'warn',
      plugins: [react()],
      css: {
        postcss: path.join(rootDir, 'postcss.config.mjs'),
      },
      define: {
        'process.env.NODE_ENV': JSON.stringify('production'),
        'process.env.NEXT_PUBLIC_DATA_SOURCE': JSON.stringify('mock'),
        'process.env.NEXT_PUBLIC_API_BASE_URL': JSON.stringify('https://api.example.com/v1'),
        'process.env.NEXT_PUBLIC_API_TIMEOUT_MS': JSON.stringify('15000'),
        'process.env.NEXT_PUBLIC_MOCK_LATENCY_MS': JSON.stringify('0'),
        'process.env.NEXT_PUBLIC_SITE_URL': JSON.stringify('http://localhost:3000'),
        __STANDALONE_INLINE_ASSETS__: JSON.stringify(inlineAssets),
      },
      resolve: {
        alias: {
          '@app': path.resolve(rootDir, 'src/app'),
          '@ds': path.resolve(rootDir, 'src/design-system'),
          '@core': path.resolve(rootDir, 'src/core'),
          '@features': path.resolve(rootDir, 'src/features'),
          '@pages': path.resolve(rootDir, 'src/pages'),
          '@shared': path.resolve(rootDir, 'src/shared'),
          'next/link': path.resolve(rootDir, 'scripts/standalone/shims/next-link.tsx'),
          'next/image': path.resolve(rootDir, 'scripts/standalone/shims/next-image.tsx'),
          'next/navigation': path.resolve(rootDir, 'scripts/standalone/shims/next-navigation.ts'),
          'server-only': path.resolve(rootDir, 'src/test/serverOnlyStub.ts'),
          '@': rootDir,
        },
      },
      build: {
        outDir: tempOutDir,
        emptyOutDir: true,
        assetsInlineLimit: 100_000_000,
        cssCodeSplit: false,
        minify: true,
        sourcemap: false,
        lib: {
          entry: path.resolve(rootDir, 'scripts/standalone/entry.tsx'),
          name: 'DideNegarAIManagement',
          formats: ['iife'],
          fileName: () => 'bundle.js',
        },
        rollupOptions: {
          output: {
            assetFileNames: 'bundle.[ext]',
          },
        },
      },
    });

    const jsPath = path.join(tempOutDir, 'bundle.js');
    const cssCandidates = fs
      .readdirSync(tempOutDir)
      .filter((name) => name.endsWith('.css'))
      .map((name) => path.join(tempOutDir, name));

    if (!fs.existsSync(jsPath)) {
      throw new Error(`Expected JS bundle at ${jsPath}`);
    }

    const rawJs = fs.readFileSync(jsPath, 'utf8').replace(/<\/script>/gi, '<\\/script>');
    const rawCss = cssCandidates
      .map((file) => fs.readFileSync(file, 'utf8'))
      .join('\n')
      .replace(/<\/style>/gi, '<\\/style>');

    const html = `<!doctype html>
<html data-standalone="1" lang="en" dir="ltr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Dide Negar AI Management — Release v.1.4.3</title>
    <meta
      name="description"
      content="Enterprise AI access, rules, model pools, enterprise SSO, and dual USD &amp; token usage control plane."
    />
    <meta property="og:title" content="Dide Negar AI Management — Release v.1.4.3" />
    <meta
      property="og:description"
      content="Enterprise AI access, rules, model pools, enterprise SSO, and dual USD &amp; token usage control plane."
    />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" type="image/png" href="${inlineAssets[logoPublicPath]}" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Vazirmatn:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
    <style id="standalone-app-css">${rawCss}</style>
  </head>
  <body>
    <div id="root"></div>
    <script id="standalone-app-js">${rawJs}</script>
  </body>
</html>
`;

    fs.writeFileSync(outputHtmlPath, html, 'utf8');
    const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
    console.log(`Generated ${path.relative(rootDir, outputHtmlPath)} (${sizeKb} KB)`);
  } finally {
    fs.rmSync(tempOutDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
