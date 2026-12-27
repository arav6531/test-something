// ---------------------------------------------------------------------------
// Forge Engine v1 — Offline Stack v2 Curated Index Adapter
// Lightweight, license-tagged code pattern references (no multi-GB raw weights).
// Strict erasable TypeScript syntax for Node 22 native TS & tsx compatibility.
// ---------------------------------------------------------------------------

export type StackV2Lang = 'ts' | 'js' | 'py' | 'go' | 'rs' | 'sql' | 'css';

export interface StackV2Pattern {
  id: string;
  source: 'stack-v2-curated';
  lang: StackV2Lang;
  license: 'MIT' | 'Apache-2.0' | 'BSD-3-Clause' | 'ISC';
  tags: string[];
  snippet: string;
  schemaHints: string[];
}

export const STACK_V2_META = {
  id: 'stack-v2-curated',
  label: 'Stack v2 Curated',
  source: 'stack-v2-curated' as const,
  licenseNote: 'Permissive OSS subset (MIT / Apache-2.0 / BSD-3-Clause / ISC)',
  description: 'Compact offline code-pattern index across TS, JS, Python, Go, Rust, SQL, and CSS.',
};

export const STACK_V2_INDEX: StackV2Pattern[] = [
  {
    id: 'sv2_ts_json_guard',
    source: 'stack-v2-curated',
    lang: 'ts',
    license: 'MIT',
    tags: ['express', 'json', 'error', '400', '404', '429', '500', 'api'],
    snippet: `export function jsonError(res: Response, status: number, code: string, message: string) {\n  return res.status(status).type('application/json').json({ ok: false, status, code, message, jsonOnly: true });\n}`,
    schemaHints: ['request_logs (id, method, route, status, latency_ms)'],
  },
  {
    id: 'sv2_ts_ndjson_stream',
    source: 'stack-v2-curated',
    lang: 'ts',
    license: 'Apache-2.0',
    tags: ['stream', 'ndjson', 'sse', 'realtime', 'build', 'api'],
    snippet: `res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');\nconst emit = (ev: unknown) => res.write(JSON.stringify(ev) + '\\n');`,
    schemaHints: ['stream_events (id, channel, payload, emitted_at)'],
  },
  {
    id: 'sv2_ts_auth_bearer',
    source: 'stack-v2-curated',
    lang: 'ts',
    license: 'MIT',
    tags: ['auth', 'rbac', 'session', 'jwt', 'security', 'saas'],
    snippet: `export function requireRole(role: string) {\n  return (req: Req, res: Res, next: Next) => req.user?.role === role ? next() : res.status(403).json({ ok: false, code: 'FORBIDDEN' });\n}`,
    schemaHints: ['users (id, email, role, active)', 'sessions (id, user_id, expires_at)'],
  },
  {
    id: 'sv2_ts_pricing_toggle',
    source: 'stack-v2-curated',
    lang: 'ts',
    license: 'MIT',
    tags: ['pricing', 'saas', 'billing', 'ecommerce', 'tiers'],
    snippet: `export function computeTierPrice(monthlyCents: number, annual: boolean) {\n  return annual ? Math.round(monthlyCents * 12 * 0.8) : monthlyCents;\n}`,
    schemaHints: ['subscriptions (id, workspace_id, plan, status, renewal_at)'],
  },
  {
    id: 'sv2_ts_form_validate',
    source: 'stack-v2-curated',
    lang: 'ts',
    license: 'ISC',
    tags: ['form', 'validation', 'booking', 'checkout', 'contact'],
    snippet: `export function validateEmail(raw: string): boolean {\n  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(raw.trim());\n}`,
    schemaHints: ['inquiries (id, email, message, created_at)', 'bookings (id, slot_id, guest_email, status)'],
  },
  {
    id: 'sv2_js_backoff_fetch',
    source: 'stack-v2-curated',
    lang: 'js',
    license: 'MIT',
    tags: ['fetch', 'retry', 'backoff', '429', 'json', 'client'],
    snippet: `export async function fetchWithBackoff(url, opts = {}, retries = 2) {\n  for (let i = 0; i <= retries; i++) {\n    const r = await fetch(url, opts);\n    if (r.status !== 429 || i === retries) return r;\n    await new Promise((ok) => setTimeout(ok, 1000 * 2 ** i));\n  }\n}`,
    schemaHints: ['rate_limits (id, route, retry_after_sec)'],
  },
  {
    id: 'sv2_js_csv_parser',
    source: 'stack-v2-curated',
    lang: 'js',
    license: 'MIT',
    tags: ['csv', 'dataset', 'jsonl', 'upload', 'dashboard'],
    snippet: `export function parseCsvRows(text) {\n  const [head, ...rows] = text.trim().split(/\\r?\\n/);\n  const cols = head.split(',').map((c) => c.trim());\n  return rows.map((line) => Object.fromEntries(line.split(',').map((v, i) => [cols[i], v.trim()])));\n}`,
    schemaHints: ['datasets (id, name, source, rows)'],
  },
  {
    id: 'sv2_py_fastapi_pydantic',
    source: 'stack-v2-curated',
    lang: 'py',
    license: 'MIT',
    tags: ['python', 'fastapi', 'api', 'validation', 'worker', 'etl'],
    snippet: `from pydantic import BaseModel\nclass JobInput(BaseModel):\n    kind: str\n    rows_limit: int = 1000`,
    schemaHints: ['jobs (id, kind, rows_processed, status, created_at)'],
  },
  {
    id: 'sv2_py_hmac_verify',
    source: 'stack-v2-curated',
    lang: 'py',
    license: 'Apache-2.0',
    tags: ['python', 'webhook', 'hmac', 'security', 'billing'],
    snippet: `import hmac, hashlib\ndef verify_sig(secret: bytes, payload: bytes, sig: str) -> bool:\n    mac = hmac.new(secret, payload, hashlib.sha256).hexdigest()\n    return hmac.compare_digest(mac, sig)`,
    schemaHints: ['webhook_deliveries (id, provider, status, attempts)'],
  },
  {
    id: 'sv2_go_http_middleware',
    source: 'stack-v2-curated',
    lang: 'go',
    license: 'BSD-3-Clause',
    tags: ['go', 'golang', 'api', 'gateway', 'middleware', 'json'],
    snippet: `func JSONContentType(next http.Handler) http.Handler {\n  return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {\n    w.Header().Set("Content-Type", "application/json; charset=utf-8")\n    next.ServeHTTP(w, r)\n  })\n}`,
    schemaHints: ['request_logs (id, method, route, status, latency_ms)'],
  },
  {
    id: 'sv2_go_migrate_runner',
    source: 'stack-v2-curated',
    lang: 'go',
    license: 'Apache-2.0',
    tags: ['go', 'sql', 'migration', 'cli', 'database'],
    snippet: `type Migration struct {\n  Version  string\n  Checksum string\n  UpSQL    string\n}`,
    schemaHints: ['schema_migrations (id, version, checksum, applied_at)'],
  },
  {
    id: 'sv2_rs_cli_args',
    source: 'stack-v2-curated',
    lang: 'rs',
    license: 'MIT',
    tags: ['rust', 'cli', 'security', 'terminal', 'scanner'],
    snippet: `pub struct ScanConfig {\n    pub target: String,\n    pub json_only: bool,\n    pub max_depth: usize,\n}`,
    schemaHints: ['cli_releases (id, target, version, sha256)'],
  },
  {
    id: 'sv2_rs_secret_mask',
    source: 'stack-v2-curated',
    lang: 'rs',
    license: 'Apache-2.0',
    tags: ['rust', 'secret', 'mask', 'security', 'vault'],
    snippet: `pub fn mask_secret(raw: &str) -> String {\n    let tail: String = raw.chars().rev().take(4).collect();\n    format!("••••{}", tail.chars().rev().collect::<String>())\n}`,
    schemaHints: ['connectors (id, key_name, masked_preview, status)'],
  },
  {
    id: 'sv2_sql_audit_table',
    source: 'stack-v2-curated',
    lang: 'sql',
    license: 'MIT',
    tags: ['sql', 'schema', 'sqlite', 'postgres', 'audit', 'database'],
    snippet: `CREATE TABLE IF NOT EXISTS builds (\n  id TEXT PRIMARY KEY,\n  domain TEXT NOT NULL,\n  status TEXT NOT NULL,\n  latency_ms INTEGER NOT NULL,\n  created_at TEXT DEFAULT CURRENT_TIMESTAMP\n);`,
    schemaHints: ['builds (id, domain, status, latency_ms, created_at)'],
  },
  {
    id: 'sv2_sql_booking_slot',
    source: 'stack-v2-curated',
    lang: 'sql',
    license: 'BSD-3-Clause',
    tags: ['sql', 'booking', 'reservation', 'unique', 'ecommerce'],
    snippet: `CREATE TABLE IF NOT EXISTS bookings (\n  id TEXT PRIMARY KEY,\n  slot_id TEXT UNIQUE NOT NULL,\n  guest_email TEXT NOT NULL,\n  status TEXT DEFAULT 'CONFIRMED'\n);`,
    schemaHints: ['slots (id, starts_at, provider, reserved)', 'bookings (id, slot_id, guest_email, status)'],
  },
  {
    id: 'sv2_css_forge_tokens',
    source: 'stack-v2-curated',
    lang: 'css',
    license: 'MIT',
    tags: ['css', 'design', 'portfolio', 'motion', 'docs', 'theme'],
    snippet: `:root {\n  --surface: #151314;\n  --container: #211F20;\n  --primary: #FFB2B7;\n  --secondary: #FFC640;\n  --tertiary: #64DCA0;\n  --ease-forge: cubic-bezier(0.22, 1, 0.36, 1);\n}`,
    schemaHints: ['ui_tokens (id, name, value)'],
  },
];

export interface StackV2SearchResult {
  pattern: StackV2Pattern;
  score: number;
  matchedTags: string[];
}

export function queryStackV2Index(
  prompt: string,
  preferredLangs: StackV2Lang[] = [],
  limit = 4
): StackV2SearchResult[] {
  const lower = prompt.toLowerCase();
  const scored = STACK_V2_INDEX.map((pattern) => {
    const matchedTags = pattern.tags.filter((tag) => lower.includes(tag));
    let score = matchedTags.length * 16;
    if (preferredLangs.includes(pattern.lang)) {
      score += 12;
    }
    return { pattern, score, matchedTags };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

export function getStackV2Summary() {
  const langs = Array.from(new Set(STACK_V2_INDEX.map((p) => p.lang)));
  return {
    ...STACK_V2_META,
    patternCount: STACK_V2_INDEX.length,
    langs,
    licenses: Array.from(new Set(STACK_V2_INDEX.map((p) => p.license))),
  };
}
