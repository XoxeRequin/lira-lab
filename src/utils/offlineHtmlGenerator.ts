export interface OfflineSeedData {
  defaultCalendarDataUrl?: string | null;
  customCalendarDataUrl?: string | null;
  customCalendarName?: string | null;
}

const OFFLINE_SEED_SCRIPT_ID = 'lira-offline-seed';

declare global {
  interface Window {
    __LIRA_OFFLINE_HTML__?: boolean;
  }
}

function escapeJsonForInlineScript(json: string): string {
  // Neutralize '<', '>' and HTML/JS line separators so the JSON payload can never close a <script> tag
  return json
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function buildSeedTag(data: OfflineSeedData): string {
  const safeJson = escapeJsonForInlineScript(
    JSON.stringify({
      defaultCalendarDataUrl: data.defaultCalendarDataUrl || null,
      customCalendarDataUrl: data.customCalendarDataUrl || null,
      customCalendarName: data.customCalendarName || null,
    })
  );
  // Build angle-bracket tags dynamically so no literal "<script ...></script>" exists in the bundled JS
  const openTag = ['<', `script id="${OFFLINE_SEED_SCRIPT_ID}" type="application/json">`].join('');
  const closeTag = ['<', '/script>'].join('');
  return `${openTag}${safeJson}${closeTag}`;
}

/**
 * Reads optional embedded calendar Base64 seed when the application is opened
 * from the downloaded standalone single-file HTML (file:// or offline).
 */
export function readEmbeddedOfflineSeed(): OfflineSeedData | null {
  try {
    const el = document.getElementById(OFFLINE_SEED_SCRIPT_ID);
    if (!el || !el.textContent) return null;
    const parsed = JSON.parse(el.textContent) as OfflineSeedData;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Replaces or inserts the seed JSON strictly inside the document's <head> slice,
 * never scanning or modifying the inlined JS bundle in <body>.
 */
function injectSeedStrictlyInHead(templateHtml: string, seedTag: string): string {
  const headOpenMatch = /<head\b[^>]*>/i.exec(templateHtml);
  if (!headOpenMatch) {
    throw new Error('Tag <head> não encontrada no template offline.');
  }
  const headContentStart = headOpenMatch.index + headOpenMatch[0].length;
  const headCloseIdx = templateHtml.toLowerCase().indexOf('</head>', headContentStart);
  if (headCloseIdx === -1) {
    throw new Error('Tag </head> não encontrada no template offline.');
  }

  let headSlice = templateHtml.slice(headContentStart, headCloseIdx);

  // Locate any existing seed script strictly within <head> using plain indexOf slicing
  const openNeedle = `id="${OFFLINE_SEED_SCRIPT_ID}"`;
  const idIdx = headSlice.indexOf(openNeedle);
  if (idIdx !== -1) {
    const scriptStart = headSlice.toLowerCase().lastIndexOf('<script', idIdx);
    const closeNeedle = ['<', '/script>'].join('');
    const scriptEndStart = headSlice.toLowerCase().indexOf(closeNeedle, idIdx);
    if (scriptStart !== -1 && scriptEndStart !== -1) {
      const scriptEnd = scriptEndStart + closeNeedle.length;
      headSlice = headSlice.slice(0, scriptStart) + seedTag + headSlice.slice(scriptEnd);
    } else {
      throw new Error('Tag de seed existente no <head> está corrompida.');
    }
  } else {
    headSlice = `\n    ${seedTag}${headSlice}`;
  }

  return (
    templateHtml.slice(0, headContentStart) +
    headSlice +
    templateHtml.slice(headCloseIdx)
  );
}

/**
 * Validates structural integrity of the final standalone HTML before download:
 * - Contains <!doctype html>, <head>...</head>, <body...>...</body>, and </html>
 * - Seed JSON inside <head> is valid JSON
 * - No leaked JS/code text exists outside <script>/<style> in <body>
 * - Module script tag opens and closes cleanly (no premature </script> leak)
 */
function validateStandaloneHtml(html: string): void {
  const lower = html.toLowerCase();
  if (!lower.trimStart().startsWith('<!doctype html>')) {
    throw new Error('HTML final sem declaração <!doctype html>.');
  }

  const headOpen = /<head\b[^>]*>/i.exec(html);
  const headCloseIdx = headOpen ? lower.indexOf('</head>', headOpen.index) : -1;
  const bodyOpen = headCloseIdx !== -1 ? /<body\b[^>]*>/i.exec(html.slice(headCloseIdx)) : null;
  const bodyOpenEnd =
    bodyOpen && headCloseIdx !== -1 ? headCloseIdx + bodyOpen.index + bodyOpen[0].length : -1;
  const bodyCloseIdx = bodyOpenEnd !== -1 ? lower.lastIndexOf('</body>') : -1;
  const htmlCloseIdx = bodyCloseIdx !== -1 ? lower.lastIndexOf('</html>') : -1;

  if (!headOpen || headCloseIdx === -1 || !bodyOpen || bodyOpenEnd === -1 || bodyCloseIdx === -1 || htmlCloseIdx === -1) {
    throw new Error('Estrutura HTML inválida (<head>, <body> ou </html> ausente).');
  }
  if (!(headCloseIdx < bodyOpenEnd && bodyOpenEnd < bodyCloseIdx && bodyCloseIdx < htmlCloseIdx)) {
    throw new Error('Ordem estrutural inválida entre <head>, <body> e </html>.');
  }

  // Validate embedded seed JSON inside <head>
  const headSlice = html.slice(headOpen.index, headCloseIdx);
  const seedIdIdx = headSlice.indexOf(`id="${OFFLINE_SEED_SCRIPT_ID}"`);
  if (seedIdIdx === -1) {
    throw new Error('Seed de calendário não encontrado no <head>.');
  }
  const seedOpenEnd = headSlice.indexOf('>', seedIdIdx);
  const closeScriptNeedle = ['<', '/script>'].join('');
  const seedCloseIdx = headSlice.toLowerCase().indexOf(closeScriptNeedle, seedOpenEnd + 1);
  if (seedOpenEnd === -1 || seedCloseIdx === -1) {
    throw new Error('Tag de seed malformada no <head>.');
  }
  const seedPayload = headSlice.slice(seedOpenEnd + 1, seedCloseIdx);
  if (/<\s*\/?\s*script/i.test(seedPayload)) {
    throw new Error('Conteúdo de seed contém tag <script> não escapada.');
  }
  JSON.parse(seedPayload);

  // Verify <body> contains only expected root mount + clean <script> tags (no leaked JS text)
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const rootEl = doc.body.querySelector('#root');
    if (!rootEl) {
      throw new Error('Elemento #root ausente no <body>.');
    }

    const scripts = Array.from(doc.querySelectorAll('script'));
    const hasModuleScript = scripts.some((s) => s.getAttribute('type') === 'module' && (s.textContent?.length ?? 0) > 100);
    if (!hasModuleScript) {
      throw new Error('Script principal da aplicação ausente ou truncado.');
    }

    // Check that no visible raw text nodes (leaked JS) exist directly inside <body>
    for (const node of Array.from(doc.body.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        const txt = (node.textContent || '').trim();
        if (txt.length > 0) {
          throw new Error('Texto/código inesperado detectado fora de <script> no <body>.');
        }
      }
    }

    // Ensure no extra unexpected element siblings besides #root and <script>
    for (const el of Array.from(doc.body.children)) {
      const tag = el.tagName.toLowerCase();
      if (tag !== 'script' && el.id !== 'root') {
        throw new Error(`Elemento inesperado <${tag}> detectado fora de <script> no <body>.`);
      }
    }
  }
}

/**
 * Builds an always-in-sync, 100% self-contained single-file HTML export
 * directly from the current compiled React application (all modes, interactive
 * zoom/pan viewport, calibration, Montagem Personalizada, and outer crop marks).
 * Embeds the active 2027 calendar (and custom calendar, if set) as Base64.
 */
export async function buildStandaloneOfflineHtml(
  options: OfflineSeedData
): Promise<string> {
  const seedTag = buildSeedTag(options);
  let templateHtml: string;

  // If the user is already running inside the standalone offline HTML file,
  // re-export cleanly from the loaded document with an empty #root.
  if (typeof window !== 'undefined' && window.__LIRA_OFFLINE_HTML__) {
    const cloned = document.documentElement.cloneNode(true) as HTMLElement;
    const rootEl = cloned.querySelector('#root');
    if (rootEl) {
      rootEl.innerHTML = '';
    }
    templateHtml = `<!doctype html>\n${cloned.outerHTML}`;
  } else {
    const res = await fetch('./offline-app.html', { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ao carregar pacote offline.`);
    }
    templateHtml = await res.text();
  }

  if (!templateHtml || !templateHtml.includes('<div id="root">')) {
    throw new Error('Template offline inválido.');
  }

  const finalHtml = injectSeedStrictlyInHead(templateHtml, seedTag);
  validateStandaloneHtml(finalHtml);
  return finalHtml;
}
