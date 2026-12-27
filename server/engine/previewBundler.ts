// ---------------------------------------------------------------------------
// Forge Live React/TSX Preview Bundler (esbuild Virtual Filesystem)
// Strictly allowlists virtual project files + React/lucide-react from host.
// Produces a 100% self-contained sandboxed srcDoc HTML with ErrorBoundary.
// Strict erasable TypeScript syntax for Node 22 native TS & tsx compatibility.
// ---------------------------------------------------------------------------
import path from 'node:path';
import esbuild from 'esbuild';
import { isSafeFilePath } from './security.ts';

export interface VirtualFile {
  path: string;
  content: string;
}

export interface BundleResult {
  ok: boolean;
  html: string;
  error?: string;
  warnings: string[];
  bytes: number;
}

const ALLOWED_BARE_IMPORTS = new Set([
  'react',
  'react-dom',
  'react-dom/client',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
  'lucide-react',
]);

function normalizeVirtualPath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
}

function buildErrorShell(title: string, message: string): string {
  const esc = (s: string) =>
    String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;padding:24px;background:#151314;color:#EDE5E5;font-family:ui-monospace,monospace;font-size:13px;line-height:1.5}
    .box{max-width:720px;margin:0 auto;padding:16px;border-radius:8px;border:1px solid #93000A;background:#211F20}
    h1{margin:0 0 8px;font-size:14px;color:#FFB4AB}
    pre{margin:0;white-space:pre-wrap;word-break:break-word;color:#E6D2D2}
  </style></head><body><div class="box"><h1>${esc(title)}</h1><pre>${esc(message)}</pre></div></body></html>`;
}

export async function bundleReactPreview(files: VirtualFile[], appTitle = 'Forge Live App'): Promise<BundleResult> {
  const fileMap = new Map<string, string>();
  const cssParts: string[] = [];

  for (const f of files) {
    const norm = normalizeVirtualPath(f.path);
    if (!isSafeFilePath(norm)) continue;
    fileMap.set(norm, f.content);
    if (norm.endsWith('.css')) {
      cssParts.push(f.content);
    }
  }

  // Locate entry file (prefer src/App.tsx -> App.tsx -> first .tsx/.jsx)
  const candidates = ['src/App.tsx', 'src/App.jsx', 'App.tsx', 'App.jsx'];
  let entryPath = candidates.find((c) => fileMap.has(c));
  if (!entryPath) {
    entryPath = Array.from(fileMap.keys()).find((p) => /\.(tsx|jsx)$/.test(p));
  }

  if (!entryPath) {
    const err = 'No React entry file (e.g., src/App.tsx) found in workspace files.';
    return { ok: false, html: buildErrorShell('Preview Entry Missing', err), error: err, warnings: [], bytes: 0 };
  }

  const bootstrapCode = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './${entryPath}';

class ForgeErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return React.createElement(
        'div',
        { style: { padding: 24, background: '#151314', color: '#FFB4AB', fontFamily: 'ui-monospace, monospace', minHeight: '100vh' } },
        React.createElement('h2', { style: { fontSize: 15, margin: '0 0 8px' } }, 'Runtime Error in Generated App'),
        React.createElement('pre', { style: { whiteSpace: 'pre-wrap', color: '#EDE5E5' } }, String(this.state.error && this.state.error.message || this.state.error))
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    React.createElement(ForgeErrorBoundary, null, React.createElement(App))
  );
}
`;

  const hostNodeModules = path.resolve(process.cwd(), 'node_modules');

  const virtualPlugin: esbuild.Plugin = {
    name: 'forge-virtual-fs',
    setup(build) {
      build.onResolve({ filter: /.*/ }, async (args) => {
        if (args.kind === 'entry-point') {
          return { path: '__forge_entry__.tsx', namespace: 'forge-virtual' };
        }
        // Allow internal node_modules dependencies resolved under the real file namespace
        if (args.namespace === 'file') {
          return null;
        }
        if (args.path.endsWith('.css')) {
          return { path: args.path, namespace: 'forge-css-stub' };
        }
        if (args.path.startsWith('.')) {
          const baseDir = args.importer === '__forge_entry__.tsx' ? '' : path.posix.dirname(args.importer);
          const rawJoined = path.posix.normalize(baseDir ? `${baseDir}/${args.path}` : args.path);
          const base = normalizeVirtualPath(rawJoined);
          const tries = [base, `${base}.tsx`, `${base}.ts`, `${base}.jsx`, `${base}.js`, `${base}/index.tsx`, `${base}/index.ts`];
          const found = tries.find((t) => fileMap.has(t));
          if (found) {
            return { path: found, namespace: 'forge-virtual' };
          }
          return { errors: [{ text: `Module not found in virtual workspace: ${args.path}` }] };
        }
        if (ALLOWED_BARE_IMPORTS.has(args.path)) {
          const resolved = await build.resolve(args.path, {
            resolveDir: process.cwd(),
            kind: args.kind,
          });
          if (resolved.errors.length > 0) return { errors: resolved.errors };
          return { path: resolved.path, namespace: 'file' };
        }
        return { errors: [{ text: `Import "${args.path}" is not allowed inside the sandboxed preview.` }] };
      });

      build.onLoad({ filter: /.*/, namespace: 'forge-css-stub' }, () => ({
        contents: '',
        loader: 'js',
      }));

      build.onLoad({ filter: /.*/, namespace: 'forge-virtual' }, (args) => {
        if (args.path === '__forge_entry__.tsx') {
          return { contents: bootstrapCode, loader: 'tsx', resolveDir: process.cwd() };
        }
        const contents = fileMap.get(args.path);
        if (contents === undefined) {
          return { errors: [{ text: `Virtual file missing: ${args.path}` }] };
        }
        const ext = path.posix.extname(args.path);
        const loader: esbuild.Loader =
          ext === '.ts' ? 'ts' : ext === '.jsx' ? 'jsx' : ext === '.js' ? 'js' : 'tsx';
        return { contents, loader, resolveDir: hostNodeModules };
      });
    },
  };

  try {
    const out = await esbuild.build({
      entryPoints: ['__forge_entry__.tsx'],
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: ['es2020'],
      jsx: 'automatic',
      minify: true,
      define: { 'process.env.NODE_ENV': '"production"' },
      plugins: [virtualPlugin],
      logLevel: 'silent',
    });

    const js = (out.outputFiles?.[0]?.text || '').replace(/<\/script/gi, '<\\/script');
    const css = cssParts.join('\n').replace(/<\/style/gi, '<\\/style');
    const escTitle = String(appTitle).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escTitle}</title><style>
      *, *::before, *::after { box-sizing: border-box; }
      html, body, #root { margin: 0; padding: 0; min-height: 100%; background: #151314; color: #EDE5E5; font-family: -apple-system, BlinkMacSystemFont, "Lato", sans-serif; }
      ${css}
    </style></head><body><div id="root"></div><script>
      window.addEventListener('error', function(e) {
        var r = document.getElementById('root');
        if (r && !r.hasChildNodes()) {
          var box = document.createElement('div');
          box.style.cssText = 'padding:24px;color:#FFB4AB;font-family:ui-monospace,monospace';
          box.textContent = 'Runtime error: ' + (e.message || 'Unknown error');
          r.appendChild(box);
        }
      });
      ${js}
    </script></body></html>`;

    return {
      ok: true,
      html,
      warnings: out.warnings.map((w) => w.text),
      bytes: Buffer.byteLength(html, 'utf-8'),
    };
  } catch (err) {
    const e = err as { errors?: Array<{ text: string; location?: { file?: string; line?: number } }>; message?: string };
    const formatted =
      Array.isArray(e?.errors) && e.errors.length > 0
        ? e.errors.map((item) => `${item.location?.file || 'app'}${item.location?.line ? `:${item.location.line}` : ''} — ${item.text}`).join('\n')
        : e?.message || 'Failed to bundle React preview.';
    return {
      ok: false,
      html: buildErrorShell('React Preview Compile Error', formatted),
      error: formatted,
      warnings: [],
      bytes: 0,
    };
  }
}
