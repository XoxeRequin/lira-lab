import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {build, defineConfig, type Plugin} from 'vite';

const OFFLINE_SEED_SCRIPT_ID = 'lira-offline-seed';
const EMPTY_SEED_TAG = `<script id="${OFFLINE_SEED_SCRIPT_ID}" type="application/json">{}</script>`;

function escapeInlineStyle(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style');
}

function escapeInlineScript(js: string): string {
  // Prevent premature </script> closing tags and neutralize HTML comment openers inside scripts
  return js.replace(/<\/script/gi, '<\\/script');
}

function assembleSingleFileHtml(
  rawHtml: string,
  readAsset: (href: string) => string | null
): string {
  let html = rawHtml;
  const inlinedModuleScripts: string[] = [];

  // Remove local modulepreload links (everything will be inlined)
  html = html.replace(
    /<link\b[^>]*rel=["']modulepreload["'][^>]*href=["'](?:\.\/|\/)([^"']+)["'][^>]*\/?>\s*/gi,
    () => ''
  );

  // Inline local stylesheets (always stays in <head>)
  html = html.replace(
    /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["'](?:\.\/|\/)([^"']+)["'][^>]*\/?>/gi,
    (match, relPath: string) => {
      if (/^https?:\/\//i.test(relPath)) return match;
      const css = readAsset(relPath);
      if (css === null) return match;
      return `<style>${escapeInlineStyle(css)}</style>`;
    }
  );

  // Extract local module scripts and place them cleanly before </body>
  html = html.replace(
    /<script\b[^>]*type=["']module["'][^>]*src=["'](?:\.\/|\/)([^"']+)["'][^>]*><\/script>\s*/gi,
    (match, relPath: string) => {
      if (/^https?:\/\//i.test(relPath)) return match;
      const js = readAsset(relPath);
      if (js === null) return match;
      inlinedModuleScripts.push(
        `<script>window.__LIRA_OFFLINE_HTML__ = true;</script>\n<script type="module">${escapeInlineScript(js)}</script>`
      );
      return '';
    }
  );

  // Insert empty seed tag right after the opening <head> tag (guaranteed before any JS/CSS)
  const headOpenMatch = /<head\b[^>]*>/i.exec(html);
  if (headOpenMatch) {
    const insertAt = headOpenMatch.index + headOpenMatch[0].length;
    html =
      html.slice(0, insertAt) +
      `\n    ${EMPTY_SEED_TAG}` +
      html.slice(insertAt);
  }

  // Append inlined module scripts strictly right before the closing </body> tag
  if (inlinedModuleScripts.length > 0) {
    const bodyCloseIdx = html.toLowerCase().lastIndexOf('</body>');
    const payload = `\n    ${inlinedModuleScripts.join('\n    ')}\n  `;
    if (bodyCloseIdx !== -1) {
      html = html.slice(0, bodyCloseIdx) + payload + html.slice(bodyCloseIdx);
    } else {
      html += payload;
    }
  }

  return html;
}

function computeSourceSignature(rootDir: string): string {
  const parts: string[] = [];
  const record = (p: string) => {
    try {
      const st = fs.statSync(p);
      parts.push(`${p}:${st.mtimeMs}:${st.size}`);
    } catch {
      // Ignore missing files
    }
  };
  record(path.resolve(rootDir, 'index.html'));
  const walk = (dir: string) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, {withFileTypes: true});
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        walk(full);
      } else {
        record(full);
      }
    }
  };
  walk(path.resolve(rootDir, 'src'));
  return parts.sort().join('|');
}

function offlineSingleFilePlugin(): Plugin {
  const rootDir = __dirname;
  let cachedDevHtml: string | null = null;
  let cachedDevSig = '';
  let inflightBuild: Promise<string> | null = null;

  const buildDevSingleFile = async (): Promise<string> => {
    const result = await build({
      root: rootDir,
      base: './',
      configFile: false,
      logLevel: 'silent',
      plugins: [react(), tailwindcss()],
      resolve: {
        dedupe: ['react', 'react-dom'],
        alias: {
          '@': path.resolve(rootDir, '.'),
        },
      },
      build: {
        write: false,
        emptyOutDir: false,
        assetsInlineLimit: 100_000_000,
      },
    });

    const outputs = Array.isArray(result) ? result : [result];
    const assetMap = new Map<string, string>();
    let indexHtml = '';

    for (const out of outputs) {
      if (!('output' in out)) continue;
      for (const item of out.output) {
        if (item.type === 'asset') {
          const content =
            typeof item.source === 'string'
              ? item.source
              : Buffer.from(item.source).toString('utf8');
          assetMap.set(item.fileName, content);
          if (item.fileName === 'index.html') {
            indexHtml = content;
          }
        } else if (item.type === 'chunk') {
          assetMap.set(item.fileName, item.code);
        }
      }
    }

    if (!indexHtml) {
      throw new Error('Failed to generate index.html for offline single-file bundle');
    }

    return assembleSingleFileHtml(indexHtml, (relPath) => {
      const normalized = relPath.replace(/^\.\//, '');
      return assetMap.get(normalized) ?? null;
    });
  };

  return {
    name: 'lira-offline-single-file',
    closeBundle(error?: Error): void {
      if (error) return;
      const distDir = path.resolve(rootDir, 'dist');
      const indexPath = path.resolve(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) return;

      const rawHtml = fs.readFileSync(indexPath, 'utf8');
      const singleHtml = assembleSingleFileHtml(rawHtml, (relPath) => {
        const clean = relPath.replace(/^\.\//, '');
        const fullPath = path.resolve(distDir, clean);
        if (!fullPath.startsWith(distDir) || !fs.existsSync(fullPath)) {
          return null;
        }
        return fs.readFileSync(fullPath, 'utf8');
      });

      fs.writeFileSync(path.resolve(distDir, 'offline-app.html'), singleHtml, 'utf8');
    },
    configureServer(server) {
      server.middlewares.use('/offline-app.html', (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          next();
          return;
        }
        const sig = computeSourceSignature(rootDir);
        const serve = (html: string) => {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          if (req.method === 'HEAD') {
            res.end();
          } else {
            res.end(html);
          }
        };

        if (cachedDevHtml && cachedDevSig === sig) {
          serve(cachedDevHtml);
          return;
        }

        if (!inflightBuild) {
          inflightBuild = buildDevSingleFile()
            .then((html) => {
              cachedDevHtml = html;
              cachedDevSig = sig;
              return html;
            })
            .finally(() => {
              inflightBuild = null;
            });
        }

        inflightBuild
          .then(serve)
          .catch((err) => {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.end(
              `Erro ao gerar HTML Único Offline: ${err instanceof Error ? err.message : String(err)}`
            );
          });
      });
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      offlineSingleFilePlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
