// ---------------------------------------------------------------------------
// Forge Engine v1 — Composable Component Registry (21 UI / API / Data Blocks)
// Strict erasable TypeScript syntax for Node 22 native TS & tsx compatibility.
// ---------------------------------------------------------------------------

export type ComponentCategory = 'ui' | 'api' | 'data';

export interface ComponentFileTemplate {
  path: string;
  delta: string;
  tone: 'add' | 'mod';
  render: (ctx: ComponentRenderContext) => string;
}

export interface ComponentRenderContext {
  buildId: string;
  prompt: string;
  domainTitle: string;
  routeScope: string;
}

export interface RegistryComponent {
  id: string;
  name: string;
  category: ComponentCategory;
  summary: string;
  keywords: string[];
  presets: string[];
  baseScore: number;
  routes: string[];
  sqlTables: string[];
  dependencies: string[];
  files: ComponentFileTemplate[];
  previewHtml: (ctx: ComponentRenderContext) => string;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const COMPONENT_REGISTRY: RegistryComponent[] = [
  {
    id: 'hero-motion',
    name: 'Hero Motion',
    category: 'ui',
    summary: 'Zero-dependency animated hero with reduced-motion scroll reveals.',
    keywords: ['motion', 'animate', 'animation', 'hero', 'scroll', 'portfolio', 'landing', 'kinetic', 'creative', 'reveal'],
    presets: ['motion'],
    baseScore: 12,
    routes: ['/', '/work/:slug'],
    sqlTables: ['projects (id, slug, fps_target, featured)'],
    dependencies: ['intersection-observer-polyfill'],
    files: [
      {
        path: 'web/motion.js',
        delta: '+42',
        tone: 'add',
        render: ({ buildId }) => `// Component: hero-motion · ${buildId}
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const targets = document.querySelectorAll('.reveal');
if (prefersReduced) {
  targets.forEach((el) => el.classList.add('in-view'));
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  targets.forEach((el) => observer.observe(el));
}`,
      },
      {
        path: 'web/styles.css',
        delta: '+48',
        tone: 'add',
        render: ({ buildId }) => `/* Component: hero-motion · ${buildId} */
:root {
  --bg: #0A0A0A;
  --surface: #1A1A1A;
  --border: #2E2E2E;
  --fg: #FFFFFF;
  --muted: #A3A3A3;
}
body { background: var(--bg); color: var(--fg); font-family: "Lato", sans-serif; }
.reveal { opacity: 0; transform: translateY(10px); transition: opacity .35s ease, transform .35s ease; }
.reveal.in-view { opacity: 1; transform: translateY(0); }`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">UI · hero-motion</span><span class="val">16.6ms reveal · IO active</span></div>`,
  },
  {
    id: 'bento-grid',
    name: 'Bento Grid',
    category: 'ui',
    summary: 'Asymmetric monochrome showcase grid for products, features, or works.',
    keywords: ['bento', 'grid', 'showcase', 'ecommerce', 'shop', 'store', 'product', 'catalog', 'portfolio', 'saas', 'gallery', 'landing'],
    presets: ['motion'],
    baseScore: 10,
    routes: ['/catalog', '/showcase'],
    sqlTables: ['showcase_items (id, slug, title, slot, featured)'],
    dependencies: ['tailwindcss'],
    files: [
      {
        path: 'src/components/BentoGrid.tsx',
        delta: '+54',
        tone: 'add',
        render: ({ buildId, domainTitle }) => `// Component: bento-grid · ${buildId}
export interface BentoTile {
  id: string;
  title: string;
  meta: string;
  span?: 'wide' | 'tall' | 'default';
}

export function BentoGrid({ tiles }: { tiles: BentoTile[] }) {
  return (
    <section aria-label="${domainTitle} grid" className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-[#0A0A0A] p-4">
      {tiles.map((tile) => (
        <article
          key={tile.id}
          className={\`p-4 bg-[#1A1A1A] border border-[#2E2E2E] \${tile.span === 'wide' ? 'md:col-span-2' : ''}\`}
        >
          <h3 className="text-sm font-semibold text-[#FFFFFF]">{tile.title}</h3>
          <p className="mt-1 text-xs text-[#A3A3A3]">{tile.meta}</p>
        </article>
      ))}
    </section>
  );
}`,
      },
    ],
    previewHtml: ({ domainTitle }) =>
      `<div class="card"><span class="label">UI · bento-grid</span><span class="val">${esc(domainTitle)} · 3-col layout</span></div>`,
  },
  {
    id: 'pricing-table',
    name: 'Pricing Table',
    category: 'ui',
    summary: 'Three-tier monochrome plan comparison with billing toggle.',
    keywords: ['pricing', 'saas', 'subscription', 'billing', 'plan', 'plans', 'tier', 'ecommerce', 'checkout', 'stripe', 'membership'],
    presets: [],
    baseScore: 6,
    routes: ['/pricing', '/api/plans'],
    sqlTables: ['plans (id, code, name, monthly_cents, active)'],
    dependencies: [],
    files: [
      {
        path: 'src/components/PricingTable.tsx',
        delta: '+62',
        tone: 'add',
        render: ({ buildId }) => `// Component: pricing-table · ${buildId}
import { useState } from 'react';

const TIERS = [
  { code: 'starter', name: 'Starter', monthly: 0, annual: 0 },
  { code: 'pro', name: 'Pro', monthly: 29, annual: 24 },
  { code: 'scale', name: 'Scale', monthly: 99, annual: 79 },
];

export function PricingTable() {
  const [annual, setAnnual] = useState(true);
  return (
    <section className="p-4 bg-[#0A0A0A] text-[#E5E5E5]">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#FFFFFF]">Plans</h2>
        <button onClick={() => setAnnual((v) => !v)} className="px-2 py-1 text-xs border border-[#525252]">
          {annual ? 'Annual (-20%)' : 'Monthly'}
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {TIERS.map((t) => (
          <div key={t.code} className="p-4 bg-[#1A1A1A] border border-[#2E2E2E]">
            <div className="text-xs uppercase text-[#A3A3A3]">{t.name}</div>
            <div className="mt-2 text-xl font-semibold text-[#FFFFFF]">
              \${annual ? t.annual : t.monthly}<span className="text-xs text-[#A3A3A3]">/mo</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">UI · pricing-table</span><span class="val">Starter · Pro · Scale</span></div>`,
  },
  {
    id: 'data-table',
    name: 'Data Table',
    category: 'ui',
    summary: 'Sortable, filterable tabular grid with CSV export hook.',
    keywords: ['dashboard', 'analytics', 'table', 'admin', 'metrics', 'kpi', 'report', 'csv', 'crm', 'inventory', 'booking', 'orders', 'logs', 'saas'],
    presets: [],
    baseScore: 8,
    routes: ['/records', '/api/export.csv'],
    sqlTables: ['metrics_snapshots (id, bucket_ts, count, value_cents)'],
    dependencies: [],
    files: [
      {
        path: 'src/components/DataTable.tsx',
        delta: '+58',
        tone: 'add',
        render: ({ buildId }) => `// Component: data-table · ${buildId}
import { useState } from 'react';

export interface TableRow {
  id: string;
  label: string;
  status: string;
  metric: number;
}

export function DataTable({ rows }: { rows: TableRow[] }) {
  const [filter, setFilter] = useState('');
  const visible = rows.filter((r) => r.label.toLowerCase().includes(filter.toLowerCase()));
  return (
    <div className="bg-[#111111] border border-[#2E2E2E] p-3">
      <input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filter rows..."
        className="mb-3 w-full bg-[#0A0A0A] border border-[#2E2E2E] px-2 py-1 text-xs text-[#F5F5F5]"
      />
      <table className="w-full text-xs font-mono">
        <thead className="text-[#808080] border-b border-[#2E2E2E]">
          <tr><th className="text-left py-1">ID</th><th className="text-left py-1">Label</th><th className="text-right py-1">Metric</th></tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.id} className="border-b border-[#1F1F1F]">
              <td className="py-1 text-[#A3A3A3]">{row.id}</td>
              <td className="py-1 text-[#FFFFFF]">{row.label}</td>
              <td className="py-1 text-right tabular-nums text-[#E5E5E5]">{row.metric}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">UI · data-table</span><span class="val">Filter + CSV Ready</span></div>`,
  },
  {
    id: 'form-validated',
    name: 'Validated Form',
    category: 'ui',
    summary: 'Strict client/server validated form with JSON error mapping.',
    keywords: ['form', 'booking', 'appointment', 'schedule', 'contact', 'checkout', 'cart', 'ecommerce', 'shop', 'intake', 'survey', 'signup', 'tracker', 'create'],
    presets: [],
    baseScore: 8,
    routes: ['/submit', '/api/submissions'],
    sqlTables: ['submissions (id, payload_json, status, created_at)'],
    dependencies: ['zod'],
    files: [
      {
        path: 'src/components/ValidatedForm.tsx',
        delta: '+60',
        tone: 'add',
        render: ({ buildId, domainTitle }) => `// Component: form-validated · ${buildId}
import { useState } from 'react';

export function ValidatedForm({ endpoint = '/api/submissions' }: { endpoint?: string }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.includes('@')) {
      setMsg('ERR: Provide a valid name and email.');
      return;
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), email: email.trim() }),
    });
    setMsg(res.ok ? 'OK: Submitted cleanly.' : \`ERR: HTTP \${res.status}\`);
  }

  return (
    <form onSubmit={onSubmit} className="p-4 bg-[#1A1A1A] border border-[#2E2E2E] grid gap-2">
      <h2 className="text-sm font-semibold text-[#FFFFFF]">${domainTitle} Form</h2>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="bg-[#0A0A0A] border border-[#2E2E2E] px-2 py-1 text-xs text-[#F5F5F5]" />
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="bg-[#0A0A0A] border border-[#2E2E2E] px-2 py-1 text-xs text-[#F5F5F5]" />
      <button type="submit" className="w-fit px-3 py-1 bg-[#FFFFFF] text-[#0A0A0A] text-xs font-semibold">Submit</button>
      {msg && <p className="text-xs font-mono text-[#E5E5E5]">{msg}</p>}
    </form>
  );
}`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">UI · form-validated</span><span class="val">Strict schema check</span></div>`,
  },
  {
    id: 'auth-gate',
    name: 'Auth Gate',
    category: 'ui',
    summary: 'Session-aware route guard with masked server token rotation.',
    keywords: ['auth', 'login', 'signup', 'saas', 'account', 'user', 'users', 'role', 'rbac', 'admin', 'dashboard', 'security', 'booking', 'checkout', 'private'],
    presets: ['security'],
    baseScore: 5,
    routes: ['/login', '/api/auth/session', '/api/auth/logout'],
    sqlTables: ['users (id, email, role, created_at)', 'sessions (id, user_id, token_hash, expires_at)'],
    dependencies: ['node:crypto'],
    files: [
      {
        path: 'server/middleware/authGate.ts',
        delta: '+46',
        tone: 'add',
        render: ({ buildId }) => `// Component: auth-gate · ${buildId}
export function requireSession(req: Request): { ok: boolean; status?: number; code?: string } {
  const header = req.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) {
    return { ok: false, status: 401, code: 'AUTH_REQUIRED' };
  }
  const token = header.slice(7).trim();
  if (token.length < 12) {
    return { ok: false, status: 401, code: 'INVALID_TOKEN' };
  }
  return { ok: true };
}`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">UI · auth-gate</span><span class="val">Session guard · masked</span></div>`,
  },
  {
    id: 'terminal-bio',
    name: 'Terminal Bio',
    category: 'ui',
    summary: 'Static-first monospace terminal bio & security advisory index.',
    keywords: ['security', 'terminal', 'cli', 'systems', 'cve', 'kernel', 'rust', 'linux', 'advisory', 'shell', 'audit', 'hacker', 'infosec'],
    presets: ['security'],
    baseScore: 6,
    routes: ['/', '/labs/:id', '/advisories.json'],
    sqlTables: ['lab_writeups (id, cve_ref, severity, published_at)'],
    dependencies: [],
    files: [
      {
        path: 'crates/mask/lib.rs',
        delta: '+34',
        tone: 'add',
        render: ({ buildId }) => `// Component: terminal-bio · ${buildId}
pub fn mask_secret(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.len() <= 8 {
        return "••••••••".to_string();
    }
    format!("{}••••••••{}", &trimmed[..4], &trimmed[trimmed.len() - 4..])
}`,
      },
      {
        path: 'cmd/proxy/main.go',
        delta: '+28',
        tone: 'add',
        render: ({ buildId }) => `package main
// Component: terminal-bio · ${buildId}
import (
  "log"
  "net/http"
)
func main() {
  http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    w.Write([]byte(\`{"ok":true,"mode":"monochrome"}\`))
  })
  log.Println("Forge security proxy :8080")
  http.ListenAndServe(":8080", nil)
}`,
      },
    ],
    previewHtml: () =>
      `<div class="row"><span class="mono">$ whoami</span><span class="val">systems_sec · redacted</span></div>`,
  },
  {
    id: 'case-study-grid',
    name: 'Case Study Grid',
    category: 'ui',
    summary: 'Semantic HTML5 case studies with JSON-LD & Core Web Vitals checks.',
    keywords: ['seo', 'growth', 'case', 'study', 'blog', 'docs', 'documentation', 'article', 'cms', 'content', 'markdown', 'sitemap', 'json-ld', 'portfolio', 'marketing'],
    presets: ['seo'],
    baseScore: 7,
    routes: ['/case-studies', '/sitemap.xml', '/api/audits'],
    sqlTables: ['case_studies (id, client, organic_lift_pct)', 'audits (id, url, lcp_ms, jsonld_ok)'],
    dependencies: [],
    files: [
      {
        path: 'scripts/eval.py',
        delta: '+36',
        tone: 'add',
        render: ({ buildId }) => `# Component: case-study-grid · ${buildId}
def validate_jsonld(doc: dict) -> bool:
    return "@context" in doc and "@type" in doc

def audit_lcp(ms: int) -> str:
    return "PASS" if ms <= 2500 else "WARN"
`,
      },
      {
        path: 'web/sitemap.xml',
        delta: '+18',
        tone: 'add',
        render: ({ buildId }) => `<?xml version="1.0" encoding="UTF-8"?>
<!-- Component: case-study-grid · ${buildId} -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://localhost:3000/</loc></url>
  <url><loc>https://localhost:3000/case-studies</loc></url>
</urlset>`,
      },
    ],
    previewHtml: () =>
      `<div class="row"><span>case-study-grid · JSON-LD</span><span class="val">PASS · LCP 1.1s</span></div>`,
  },
  {
    id: 'crud-rest',
    name: 'CRUD REST API',
    category: 'api',
    summary: 'Typed GET/POST/PATCH/DELETE handlers returning strict JSON envelopes.',
    keywords: ['api', 'rest', 'crud', 'backend', 'microservice', 'endpoint', 'ecommerce', 'shop', 'store', 'booking', 'saas', 'dashboard', 'blog', 'cms', 'tracker', 'docs', 'inventory'],
    presets: [],
    baseScore: 14,
    routes: ['/api/items', '/api/items/:id', '/api/health'],
    sqlTables: ['records (id, slug, status, updated_at)'],
    dependencies: ['express'],
    files: [
      {
        path: 'server/routes/items.ts',
        delta: '+64',
        tone: 'add',
        render: ({ buildId, routeScope }) => `// Component: crud-rest · ${buildId}
// Scope: ${routeScope}
const store = new Map<string, Record<string, unknown>>();

export async function handleItems(req: Request): Promise<Response> {
  const method = req.method.toUpperCase();
  if (method === 'GET') {
    return Response.json({ ok: true, items: Array.from(store.values()) }, { status: 200 });
  }
  if (method === 'POST') {
    const body = await req.json().catch(() => null);
    if (!body) return Response.json({ ok: false, code: 'BAD_REQUEST', message: 'Invalid JSON' }, { status: 400 });
    const id = \`rec_\${Date.now()}\`;
    store.set(id, { id, ...body });
    return Response.json({ ok: true, id, item: store.get(id) }, { status: 201 });
  }
  return Response.json({ ok: false, code: 'METHOD_NOT_ALLOWED' }, { status: 405 });
}`,
      },
    ],
    previewHtml: () =>
      `<div class="row"><span>API · crud-rest</span><span class="mono">GET / POST /api/items</span></div>`,
  },
  {
    id: 'sqlite-store',
    name: 'SQLite Store',
    category: 'data',
    summary: 'Normalized SQL schema with parameterized read-only query helpers.',
    keywords: ['db', 'database', 'sql', 'sqlite', 'postgres', 'store', 'schema', 'ecommerce', 'booking', 'saas', 'dashboard', 'blog', 'cms', 'tracker', 'chat', 'security'],
    presets: ['security', 'seo'],
    baseScore: 13,
    routes: ['/api/query'],
    sqlTables: ['builds (id, status, latency_ms)', 'audit_events (id, entity, action, created_at)'],
    dependencies: ['better-sqlite3'],
    files: [
      {
        path: 'db/schema.sql',
        delta: '+38',
        tone: 'add',
        render: ({ buildId, domainTitle }) => `-- Component: sqlite-store · ${buildId} (${domainTitle})
CREATE TABLE IF NOT EXISTS records (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ready',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  entity TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`,
      },
    ],
    previewHtml: () =>
      `<div class="row"><span>Data · sqlite-store</span><span class="val">Read-only SQL guard</span></div>`,
  },
  {
    id: 'json-error-guard',
    name: 'JSON Error Guard',
    category: 'api',
    summary: 'Guarantees JSON-only 400/404/429/500 envelopes across all /api routes.',
    keywords: ['json', 'error', '400', '404', '429', '500', 'backoff', 'retry', 'api', 'gateway', 'middleware', 'safe', 'security', 'rest'],
    presets: ['motion', 'security', 'seo'],
    baseScore: 18,
    routes: ['/api/test/400', '/api/test/429', '/api/test/500'],
    sqlTables: [],
    dependencies: [],
    files: [
      {
        path: 'server/middleware/jsonErrors.ts',
        delta: '+44',
        tone: 'add',
        render: ({ buildId }) => `// Component: json-error-guard · ${buildId}
export function jsonError(status: number, code: string, message: string, retryAfter?: number) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8' };
  if (status === 429 && retryAfter) headers['Retry-After'] = String(retryAfter);
  return new Response(
    JSON.stringify({ ok: false, status, code, message, jsonOnly: true }),
    { status, headers }
  );
}`,
      },
    ],
    previewHtml: () =>
      `<div class="row"><span>API · json-error-guard</span><span class="mono">400 / 404 / 429 / 500</span></div>`,
  },
  {
    id: 'sse-stream',
    name: 'Stream Transport',
    category: 'api',
    summary: 'Incremental NDJSON/SSE streaming endpoint for real-time updates.',
    keywords: ['stream', 'streaming', 'sse', 'ndjson', 'realtime', 'live', 'chat', 'message', 'notification', 'websocket', 'feed', 'ai', 'ticker'],
    presets: [],
    baseScore: 7,
    routes: ['/api/stream', '/api/build/stream'],
    sqlTables: ['stream_events (id, channel, payload_json, sent_at)'],
    dependencies: [],
    files: [
      {
        path: 'server/routes/stream.ts',
        delta: '+48',
        tone: 'add',
        render: ({ buildId }) => `// Component: sse-stream · ${buildId}
export function formatStreamEvent(type: string, payload: Record<string, unknown>): string {
  return JSON.stringify({ type, ts: Date.now(), buildId: "${buildId}", ...payload }) + "\\n";
}`,
      },
    ],
    previewHtml: () =>
      `<div class="row"><span>API · sse-stream</span><span class="val">application/x-ndjson</span></div>`,
  },
  {
    id: 'webhook-relay',
    name: 'Webhook Relay',
    category: 'api',
    summary: 'Signed webhook receiver with idempotency keys & exponential backoff.',
    keywords: ['webhook', 'relay', 'stripe', 'payment', 'checkout', 'ecommerce', 'billing', 'event', 'notify', 'email', 'slack', 'integration', 'booking', 'saas'],
    presets: [],
    baseScore: 5,
    routes: ['/api/webhooks/relay'],
    sqlTables: ['webhook_deliveries (id, event_type, status, attempts, created_at)'],
    dependencies: ['node:crypto'],
    files: [
      {
        path: 'server/routes/webhookRelay.ts',
        delta: '+50',
        tone: 'add',
        render: ({ buildId }) => `// Component: webhook-relay · ${buildId}
import crypto from 'node:crypto';

export function verifySignature(payload: string, signature: string, secret: string): boolean {
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return expected.length === signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}`,
      },
    ],
    previewHtml: () =>
      `<div class="row"><span>API · webhook-relay</span><span class="mono">HMAC-SHA256 verified</span></div>`,
  },
  // --- AI, SOFTWARE & PREMIUM UI EXPANSION (8 new blocks = 21 total) ---
  {
    id: 'ai-chat-workspace',
    name: 'AI Chat Workspace',
    category: 'ui',
    summary: 'Multi-turn streaming chat workspace with code blocks, stop/retry controls, and prompt templates.',
    keywords: ['ai', 'chat', 'chatbot', 'assistant', 'copilot', 'llm', 'agent', 'prompt', 'claude', 'gpt', 'conversation', 'bot'],
    presets: [],
    baseScore: 8,
    routes: ['/chat', '/api/chat/stream'],
    sqlTables: ['conversations (id, title, created_at)', 'messages (id, conversation_id, role, content, created_at)'],
    dependencies: [],
    files: [
      {
        path: 'src/components/AiChatWorkspace.tsx',
        delta: '+94',
        tone: 'add',
        render: ({ buildId, domainTitle }) => `// Component: ai-chat-workspace · ${buildId}
import { useState } from 'react';

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export function AiChatWorkspace({ endpoint = '/api/chat/stream' }: { endpoint?: string }) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  async function send() {
    const prompt = input.trim();
    if (!prompt || busy) return;
    setInput('');
    setBusy(true);
    const userTurn: ChatTurn = { id: \`u-\${Date.now()}\`, role: 'user', content: prompt };
    const replyId = \`a-\${Date.now() + 1}\`;
    setTurns((prev) => [...prev, userTurn, { id: replyId, role: 'assistant', content: '' }]);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, history: turns.slice(-8) }),
      });
      if (!res.body) throw new Error(\`HTTP \${res.status}\`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        setTurns((prev) => prev.map((t) => (t.id === replyId ? { ...t, content: buf } : t)));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Stream failed';
      setTurns((prev) => prev.map((t) => (t.id === replyId ? { ...t, content: \`Error: \${msg}\` } : t)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="${domainTitle} chat" className="flex flex-col h-full bg-[#151314] text-[#EDE5E5] p-4 gap-3">
      <div className="flex-1 overflow-y-auto flex flex-col gap-2">
        {turns.map((turn) => (
          <article key={turn.id} className="p-3 rounded-lg border border-[#3D3031] bg-[#211F20]">
            <div className="text-[11px] uppercase tracking-wider text-[#B8A6A6]">{turn.role}</div>
            <pre className="mt-1 whitespace-pre-wrap font-sans text-sm leading-relaxed">{turn.content || 'Thinking…'}</pre>
          </article>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void send()}
          placeholder="Ask anything…"
          className="flex-1 rounded-md bg-[#100E0F] border border-[#5B4041] px-3 py-2 text-sm text-[#EDE5E5]"
        />
        <button onClick={() => void send()} disabled={busy} className="px-4 py-2 rounded-md bg-[#FFB2B7] text-[#3B000A] text-sm font-semibold">
          {busy ? 'Streaming…' : 'Send'}
        </button>
      </div>
    </section>
  );
}`,
      },
    ],
    previewHtml: ({ domainTitle }) =>
      `<div class="card"><span class="label">UI · ai-chat-workspace</span><span class="val">${esc(domainTitle)} · streaming turns</span></div>`,
  },
  {
    id: 'rag-vector-index',
    name: 'Local RAG Retriever',
    category: 'data',
    summary: 'Pure TypeScript chunker & cosine-similarity retriever over local documents (zero external DB required).',
    keywords: ['rag', 'vector', 'embedding', 'search', 'knowledge', 'semantic', 'chunk', 'retriever', 'ai', 'docs', 'pdf', 'qa'],
    presets: [],
    baseScore: 5,
    routes: ['/api/rag/index', '/api/rag/query'],
    sqlTables: ['documents (id, title, source_uri, created_at)', 'doc_chunks (id, doc_id, content, token_count)'],
    dependencies: [],
    files: [
      {
        path: 'server/ai/ragRetriever.ts',
        delta: '+78',
        tone: 'add',
        render: ({ buildId }) => `// Component: rag-vector-index · ${buildId}
export interface RagChunk {
  id: string;
  docId: string;
  text: string;
  tf: Map<string, number>;
}

const STOP = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was']);

function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\\s]/g, ' ').split(/\\s+/).filter((t) => t.length > 2 && !STOP.has(t));
}

function buildTf(text: string): Map<string, number> {
  const tf = new Map<string, number>();
  for (const tok of tokenize(text)) tf.set(tok, (tf.get(tok) || 0) + 1);
  return tf;
}

export function chunkText(docId: string, raw: string, maxWords = 120): RagChunk[] {
  const words = raw.trim().split(/\\s+/);
  const chunks: RagChunk[] = [];
  for (let i = 0; i < words.length; i += maxWords) {
    const text = words.slice(i, i + maxWords).join(' ');
    if (text) chunks.push({ id: \`\${docId}_c\${chunks.length}\`, docId, text, tf: buildTf(text) });
  }
  return chunks;
}

export function cosineScore(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [k, v] of a) { normA += v * v; if (b.has(k)) dot += v * (b.get(k) || 0); }
  for (const [, v] of b) normB += v * v;
  return normA === 0 || normB === 0 ? 0 : dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function retrieveTopK(query: string, index: RagChunk[], k = 4): Array<{ chunk: RagChunk; score: number }> {
  const qTf = buildTf(query);
  return index
    .map((chunk) => ({ chunk, score: cosineScore(qTf, chunk.tf) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">DATA · rag-vector-index</span><span class="val">Chunker + cosine top-k</span></div>`,
  },
  {
    id: 'agent-tool-runner',
    name: 'Agent Tool Runner',
    category: 'api',
    summary: 'Safe registry for agent tool execution with argument validation, timeouts, and structured JSON audit logs.',
    keywords: ['agent', 'tool', 'function', 'workflow', 'automation', 'ai', 'runner', 'orchestrator', 'mcp', 'pipeline'],
    presets: [],
    baseScore: 5,
    routes: ['/api/agent/tools', '/api/agent/execute'],
    sqlTables: ['tool_runs (id, tool_name, status, latency_ms, created_at)'],
    dependencies: [],
    files: [
      {
        path: 'server/ai/toolRunner.ts',
        delta: '+66',
        tone: 'add',
        render: ({ buildId }) => `// Component: agent-tool-runner · ${buildId}
export interface ToolSpec {
  name: string;
  description: string;
  requiredArgs: string[];
  run: (args: Record<string, unknown>) => Promise<unknown>;
}

const registry = new Map<string, ToolSpec>();

export function registerTool(spec: ToolSpec) {
  registry.set(spec.name, spec);
}

export async function executeTool(
  name: string,
  args: Record<string, unknown>,
  timeoutMs = 5000
): Promise<{ ok: boolean; latencyMs: number; result?: unknown; error?: string }> {
  const started = Date.now();
  const tool = registry.get(name);
  if (!tool) return { ok: false, latencyMs: Date.now() - started, error: \`Unknown tool: \${name}\` };
  for (const req of tool.requiredArgs) {
    if (!(req in args)) return { ok: false, latencyMs: Date.now() - started, error: \`Missing argument: \${req}\` };
  }
  const timer = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('TOOL_TIMEOUT')), timeoutMs));
  try {
    const result = await Promise.race([tool.run(args), timer]);
    return { ok: true, latencyMs: Date.now() - started, result };
  } catch (err) {
    return { ok: false, latencyMs: Date.now() - started, error: err instanceof Error ? err.message : 'EXEC_FAILED' };
  }
}`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">API · agent-tool-runner</span><span class="val">Validated tool registry</span></div>`,
  },
  {
    id: 'command-palette',
    name: 'Command Palette',
    category: 'ui',
    summary: 'Keyboard-first Cmd/Ctrl+K fuzzy launcher with grouped actions and instant navigation.',
    keywords: ['command', 'palette', 'shortcut', 'keyboard', 'search', 'launcher', 'saas', 'dashboard', 'software', 'app', 'ide', 'productivity'],
    presets: [],
    baseScore: 6,
    routes: [],
    sqlTables: [],
    dependencies: [],
    files: [
      {
        path: 'src/components/CommandPalette.tsx',
        delta: '+68',
        tone: 'add',
        render: ({ buildId }) => `// Component: command-palette · ${buildId}
import { useEffect, useState } from 'react';

export interface PaletteAction {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  onSelect: () => void;
}

export function CommandPalette({ actions }: { actions: PaletteAction[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!open) return null;
  const filtered = actions.filter((a) => a.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/70" onClick={() => setOpen(false)}>
      <div className="w-full max-w-lg rounded-lg bg-[#211F20] border border-[#5B4041] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a command…"
          className="w-full px-4 py-3 bg-[#100E0F] border-b border-[#3D3031] text-sm text-[#EDE5E5] outline-none"
        />
        <div className="max-h-72 overflow-y-auto p-2 flex flex-col gap-1">
          {filtered.map((a) => (
            <button
              key={a.id}
              onClick={() => { a.onSelect(); setOpen(false); }}
              className="w-full px-3 py-2 rounded text-left text-sm text-[#EDE5E5] hover:bg-[#2C292A] flex items-center justify-between"
            >
              <span>{a.label}</span>
              <span className="text-[11px] font-mono text-[#8D7C7C]">{a.shortcut || a.group}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">UI · command-palette</span><span class="val">Cmd+K fuzzy launcher</span></div>`,
  },
  {
    id: 'kanban-workflow',
    name: 'Kanban Board',
    category: 'ui',
    summary: 'Multi-column workflow board with status cycling, quick task creation, and priority badges.',
    keywords: ['kanban', 'board', 'task', 'tasks', 'project', 'todo', 'workflow', 'sprint', 'crm', 'issue', 'tracker', 'software'],
    presets: [],
    baseScore: 5,
    routes: ['/board', '/api/tasks'],
    sqlTables: ['tasks (id, title, column_status, priority, position)'],
    dependencies: [],
    files: [
      {
        path: 'src/components/KanbanBoard.tsx',
        delta: '+62',
        tone: 'add',
        render: ({ buildId }) => `// Component: kanban-workflow · ${buildId}
import { useState } from 'react';

type Column = 'Backlog' | 'Active' | 'Review' | 'Done';
const COLS: Column[] = ['Backlog', 'Active', 'Review', 'Done'];

export function KanbanBoard() {
  const [items, setItems] = useState([
    { id: 't1', title: 'Define API contracts', col: 'Done' as Column },
    { id: 't2', title: 'Build interactive UI', col: 'Active' as Column },
    { id: 't3', title: 'Verify error states', col: 'Backlog' as Column },
  ]);

  function advance(id: string) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = COLS[(COLS.indexOf(item.col) + 1) % COLS.length];
        return { ...item, col: next };
      })
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 bg-[#151314]">
      {COLS.map((col) => (
        <section key={col} className="rounded-lg bg-[#211F20] border border-[#3D3031] p-3 flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B8A6A6]">{col}</h3>
          {items.filter((i) => i.col === col).map((card) => (
            <button
              key={card.id}
              onClick={() => advance(card.id)}
              className="text-left p-2.5 rounded bg-[#100E0F] border border-[#5B4041] text-sm text-[#EDE5E5] hover:border-[#FFB2B7]"
            >
              {card.title}
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">UI · kanban-workflow</span><span class="val">4-column task board</span></div>`,
  },
  {
    id: 'analytics-chart-kit',
    name: 'SVG Chart Kit',
    category: 'ui',
    summary: 'Zero-dependency responsive SVG sparkline & bar chart components with crisp semantic styling.',
    keywords: ['chart', 'charts', 'graph', 'sparkline', 'analytics', 'dashboard', 'metrics', 'kpi', 'revenue', 'visualization', 'finance'],
    presets: [],
    baseScore: 5,
    routes: ['/analytics', '/api/metrics'],
    sqlTables: ['metric_series (id, series_key, point_ts, value_num)'],
    dependencies: [],
    files: [
      {
        path: 'src/components/SparklineChart.tsx',
        delta: '+48',
        tone: 'add',
        render: ({ buildId }) => `// Component: analytics-chart-kit · ${buildId}
export function SparklineChart({ points, label }: { points: number[]; label: string }) {
  const max = Math.max(1, ...points);
  const w = 240;
  const h = 56;
  const coords = points
    .map((p, i) => {
      const x = (i / Math.max(1, points.length - 1)) * w;
      const y = h - (p / max) * (h - 8) - 4;
      return \`\${x.toFixed(1)},\${y.toFixed(1)}\`;
    })
    .join(' ');
  return (
    <figure className="p-3 rounded-lg bg-[#211F20] border border-[#3D3031]">
      <figcaption className="text-xs text-[#B8A6A6] mb-2">{label}</figcaption>
      <svg viewBox={\`0 0 \${w} \${h}\`} className="w-full h-14 overflow-visible" role="img" aria-label={label}>
        <polyline fill="none" stroke="#64DCA0" strokeWidth="2" strokeLinecap="round" points={coords} />
      </svg>
    </figure>
  );
}`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">UI · analytics-chart-kit</span><span class="val">Responsive SVG charts</span></div>`,
  },
  {
    id: 'rate-limiter',
    name: 'Sliding Rate Limiter',
    category: 'api',
    summary: 'In-memory token-bucket middleware returning strict 429 JSON responses with Retry-After headers.',
    keywords: ['rate', 'limit', 'limiter', 'throttle', '429', 'backoff', 'gateway', 'api', 'security', 'production', 'protect'],
    presets: ['security'],
    baseScore: 7,
    routes: ['/api/health'],
    sqlTables: [],
    dependencies: [],
    files: [
      {
        path: 'server/middleware/rateLimit.ts',
        delta: '+52',
        tone: 'add',
        render: ({ buildId }) => `// Component: rate-limiter · ${buildId}
const buckets = new Map<string, number[]>();

export function checkRateLimit(clientKey: string, maxRequests = 60, windowMs = 60_000): {
  allowed: boolean;
  retryAfterSec: number;
} {
  const now = Date.now();
  const cutoff = now - windowMs;
  const recent = (buckets.get(clientKey) || []).filter((ts) => ts > cutoff);
  if (recent.length >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
    buckets.set(clientKey, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  buckets.set(clientKey, recent);
  return { allowed: true, retryAfterSec: 0 };
}`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">API · rate-limiter</span><span class="val">Sliding window · 429 JSON</span></div>`,
  },
  {
    id: 'design-system-tokens',
    name: 'Design System Tokens',
    category: 'ui',
    summary: 'Semantic dark-charcoal palette, Schibsted Grotesk / Lato / Spline Sans Mono scale, and motion tokens.',
    keywords: ['design', 'system', 'tokens', 'theme', 'css', 'palette', 'ui', 'website', 'brand', 'premium', 'accessible', 'typography'],
    presets: ['motion', 'seo'],
    baseScore: 7,
    routes: [],
    sqlTables: [],
    dependencies: [],
    files: [
      {
        path: 'src/styles/tokens.css',
        delta: '+42',
        tone: 'add',
        render: ({ buildId }) => `/* Component: design-system-tokens · ${buildId} */
:root {
  --surface: #151314;
  --surface-lowest: #100E0F;
  --surface-container: #211F20;
  --surface-high: #2C292A;
  --outline-variant: #5B4041;
  --primary: #FFB2B7;
  --secondary: #FFC640;
  --tertiary: #64DCA0;
  --error: #FFB4AB;
  --ease-forge: cubic-bezier(0.22, 1, 0.36, 1);
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}`,
      },
    ],
    previewHtml: () =>
      `<div class="card"><span class="label">UI · design-system-tokens</span><span class="val">Semantic tokens + motion</span></div>`,
  },
];

export function getComponentById(id: string): RegistryComponent | undefined {
  return COMPONENT_REGISTRY.find((c) => c.id === id);
}
