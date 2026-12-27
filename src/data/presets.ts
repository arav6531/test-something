import type {
  Blueprint,
  ChatMessage,
  DiffPatch,
  PlanTask,
  PresetId,
  QaCheckItem,
  WorkspaceFile,
} from '../types/forge';

export interface PortfolioPreset {
  id: PresetId;
  kicker: string;
  kickerTone: 'primary' | 'secondary' | 'tertiary';
  icon: string;
  title: string;
  description: string;
  filesHint: string;
  prompt: string;
  url: string;
  badge: string;
  previewDesc: string;
  stat1Label: string;
  stat1Val: string;
  stat2Label: string;
  stat2Val: string;
  workspaceArch: string;
  focusFile: string;
  blueprint: Blueprint;
  tasks: PlanTask[];
  workspaceFiles: WorkspaceFile[];
  diffPatch: DiffPatch;
  editFiles: string;
  editDb: string;
  editRoutes: string;
}

const MONO_DS = 'Forge Stitch tokens (#151314 / #211F20 / #FFB2B7 / #FFC640 / #64DCA0), Schibsted Grotesk, Lato & Spline Sans Mono.';

const MOTION_FILES: WorkspaceFile[] = [
  {
    path: 'web/index.html',
    name: 'index.html',
    langBadge: 'HTML',
    langColor: 'primary',
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Motion Dev Portfolio</title>
    <link rel="stylesheet" href="./styles.css" />
  </head>
  <body>
    <header class="hero reveal">
      <h1>Motion Dev Portfolio</h1>
      <p>Choreographed keyframes &amp; 60fps scroll reveals.</p>
    </header>
    <main class="grid">
      <article class="card reveal">Kinetic Grid</article>
      <article class="card reveal">Scroll Timeline</article>
      <article class="card reveal">Reduced Motion Guard</article>
    </main>
    <script src="./motion.js"></script>
  </body>
</html>`,
  },
  {
    path: 'web/styles.css',
    name: 'styles.css',
    langBadge: 'CSS',
    langColor: 'tertiary',
    content: `:root {
  --bg: #0A0A0A;
  --surface: #1A1A1A;
  --border: #2E2E2E;
  --fg: #F5F5F5;
  --muted: #A3A3A3;
}
body {
  background: var(--bg);
  color: var(--fg);
  font-family: "Lato", sans-serif;
}
.reveal {
  opacity: 0;
  transform: translateY(10px);
  transition: opacity 0.35s ease, transform 0.35s ease;
}
.reveal.in-view {
  opacity: 1;
  transform: translateY(0);
}`,
  },
  {
    path: 'web/motion.js',
    name: 'motion.js',
    langBadge: 'JS',
    langColor: 'secondary',
    content: `const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduced) {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in-view'));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
}`,
  },
  {
    path: 'web/components/ProjectCard.tsx',
    name: 'ProjectCard.tsx',
    langBadge: 'TS',
    langColor: 'primary',
    content: `interface ProjectCardProps {
  slug: string;
  title: string;
  fpsTarget: number;
}

export function ProjectCard({ slug, title, fpsTarget }: ProjectCardProps) {
  return (
    <a href={\`/work/\${slug}\`} className="block p-4 bg-[#1A1A1A] border border-[#2E2E2E]">
      <h2 className="text-sm font-semibold text-[#FFFFFF]">{title}</h2>
      <span className="text-xs text-[#A3A3A3]">{fpsTarget} fps target</span>
    </a>
  );
}`,
  },
  {
    path: 'server/routes/telemetry.ts',
    name: 'telemetry.ts',
    langBadge: 'TS',
    langColor: 'primary',
    content: `export async function handleTelemetry(): Promise<Response> {
  return Response.json(
    { ok: true, heroRevealMs: 16.6, bundleKb: 4.2, reducedMotionSupported: true },
    { status: 200 }
  );
}`,
  },
  {
    path: 'db/schema.sql',
    name: 'schema.sql',
    langBadge: 'SQL',
    langColor: 'secondary',
    content: `CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  fps_target INTEGER NOT NULL DEFAULT 60,
  featured BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE case_studies (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  media_url TEXT NOT NULL,
  year INTEGER NOT NULL
);`,
  },
];

const SECURITY_FILES: WorkspaceFile[] = [
  {
    path: 'web/index.html',
    name: 'index.html',
    langBadge: 'HTML',
    langColor: 'primary',
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Security &amp; Systems</title>
  </head>
  <body>
    <main>
      <h1>$ whoami — systems_sec</h1>
      <p>Advisory index, CVE writeups, and strict secret hygiene.</p>
      <a href="/advisories.json">advisories.json</a>
    </main>
  </body>
</html>`,
  },
  {
    path: 'crates/mask/lib.rs',
    name: 'lib.rs',
    langBadge: 'RS',
    langColor: 'secondary',
    content: `pub fn mask_secret(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.len() <= 8 {
        return "••••••••".to_string();
    }
    let prefix = &trimmed[..4];
    let suffix = &trimmed[trimmed.len() - 4..];
    format!("{}••••••••{}", prefix, suffix)
}

pub fn is_redacted(val: &str) -> bool {
    val.contains("••••") || val.contains("***")
}`,
  },
  {
    path: 'cmd/proxy/main.go',
    name: 'main.go',
    langBadge: 'GO',
    langColor: 'tertiary',
    content: `package main

import (
  "log"
  "net/http"
)

func main() {
  http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    w.WriteHeader(http.StatusOK)
    w.Write([]byte(\`{"ok":true,"service":"sec-proxy"}\`))
  })
  log.Println("Security proxy listening on :8080")
  http.ListenAndServe(":8080", nil)
}`,
  },
  {
    path: 'server/routes/advisories.ts',
    name: 'advisories.ts',
    langBadge: 'TS',
    langColor: 'primary',
    content: `export async function handleAdvisories(): Promise<Response> {
  return Response.json(
    {
      ok: true,
      redacted: true,
      advisories: [
        { id: 'CVE-2026-1042', severity: 'INFO', status: 'Patched' },
        { id: 'CVE-2026-0918', severity: 'WARN', status: 'Mitigated' },
      ],
    },
    { status: 200 }
  );
}`,
  },
  {
    path: 'web/styles.css',
    name: 'styles.css',
    langBadge: 'CSS',
    langColor: 'tertiary',
    content: `:root {
  --bg: #0A0A0A;
  --surface: #111111;
  --border: #2E2E2E;
  --fg: #F5F5F5;
}
body {
  background: var(--bg);
  color: var(--fg);
  font-family: "Spline Sans Mono", monospace;
}`,
  },
  {
    path: 'db/schema.sql',
    name: 'schema.sql',
    langBadge: 'SQL',
    langColor: 'secondary',
    content: `CREATE TABLE lab_writeups (
  id TEXT PRIMARY KEY,
  cve_ref TEXT NOT NULL,
  severity TEXT NOT NULL,
  published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE systems_notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  diagram_uri TEXT NOT NULL,
  sha256 TEXT NOT NULL
);`,
  },
];

const SEO_FILES: WorkspaceFile[] = [
  {
    path: 'web/index.html',
    name: 'index.html',
    langBadge: 'HTML',
    langColor: 'primary',
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>SEO &amp; Growth Studio</title>
    <script type="application/ld+json">
      { "@context": "https://schema.org", "@type": "Organization", "name": "Growth Studio" }
    </script>
  </head>
  <body>
    <main>
      <h1>SEO &amp; Growth Studio</h1>
      <p>Technical audits, Core Web Vitals checklists, and structured data.</p>
    </main>
  </body>
</html>`,
  },
  {
    path: 'web/styles.css',
    name: 'styles.css',
    langBadge: 'CSS',
    langColor: 'tertiary',
    content: `:root {
  --bg: #0A0A0A;
  --surface: #1A1A1A;
  --border: #2E2E2E;
  --fg: #E5E5E5;
}
body {
  background: var(--bg);
  color: var(--fg);
  font-family: "Lato", sans-serif;
}`,
  },
  {
    path: 'scripts/eval.py',
    name: 'eval.py',
    langBadge: 'PY',
    langColor: 'tertiary',
    content: `import json

def validate_jsonld(schema: dict) -> bool:
    """Confirm JSON-LD contains required schema.org context keys."""
    return "@context" in schema and "@type" in schema

def audit_lcp(ms: int) -> str:
    return "PASS" if ms <= 2500 else "WARN"`,
  },
  {
    path: 'server/routes/audits.ts',
    name: 'audits.ts',
    langBadge: 'TS',
    langColor: 'primary',
    content: `export async function handleAudits(): Promise<Response> {
  return Response.json(
    {
      ok: true,
      lcpMs: 1120,
      cls: 0.02,
      jsonldValid: true,
      avgOrganicLiftPct: 142,
    },
    { status: 200 }
  );
}`,
  },
  {
    path: 'web/sitemap.xml',
    name: 'sitemap.xml',
    langBadge: 'XML',
    langColor: 'outline',
    content: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://localhost:3000/</loc></url>
  <url><loc>https://localhost:3000/case-studies</loc></url>
</urlset>`,
  },
  {
    path: 'db/schema.sql',
    name: 'schema.sql',
    langBadge: 'SQL',
    langColor: 'secondary',
    content: `CREATE TABLE case_studies (
  id TEXT PRIMARY KEY,
  client TEXT NOT NULL,
  organic_lift_pct REAL NOT NULL
);

CREATE TABLE audits (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  lcp_ms INTEGER NOT NULL,
  jsonld_ok BOOLEAN NOT NULL
);`,
  },
];

export const PORTFOLIO_PRESETS: Record<PresetId, PortfolioPreset> = {
  motion: {
    id: 'motion',
    kicker: 'Frontend · Motion',
    kickerTone: 'primary',
    icon: 'animation',
    title: 'Motion Dev Portfolio',
    description: 'Animated hero, project cards & scroll reveals.',
    filesHint: '6 files · motion.js',
    prompt: 'Build Motion Dev Portfolio with animated hero, project cards, scroll reveals, index.html, styles.css, and motion.js.',
    url: 'http://localhost:3000/motion-dev',
    badge: 'OK · 60fps',
    previewDesc: 'Animated hero, staggered project cards, and IntersectionObserver scroll reveals (index.html, styles.css, motion.js).',
    stat1Label: 'Hero Reveal',
    stat1Val: '16.6ms',
    stat2Label: 'Bundle Size',
    stat2Val: '4.2 KB',
    workspaceArch: 'Motion Dev Portfolio: CSS keyframes + IntersectionObserver reveals across 6 files.',
    focusFile: 'web/motion.js',
    blueprint: {
      architecture: 'Zero-dependency CSS keyframes + IntersectionObserver scroll reveals with reduced-motion fallback.',
      designSystem: MONO_DS,
      filePlan: MOTION_FILES.map((f) => ({ path: f.path, delta: `+${f.content.split('\n').length}`, tone: 'add' as const })),
      dbSchema: [
        'projects (id, slug, fps_target, featured)',
        'case_studies (id, title, media_url, year)',
      ],
      routeScope: '/, /work/:slug, /api/projects, /api/telemetry',
    },
    tasks: [
      { id: 't1', label: 'Build animated hero & scroll reveals', status: 'Verified' },
      { id: 't2', label: 'Scaffold staggered project cards', status: 'Building' },
      { id: 't3', label: 'Add reduced-motion media guard', status: 'Todo' },
      { id: 't4', label: 'Wire /api/telemetry endpoint', status: 'Todo' },
    ],
    workspaceFiles: MOTION_FILES,
    diffPatch: {
      filePath: 'web/motion.js',
      header: '@@ -1,6 +1,12 @@ web/motion.js',
      lines: [
        { type: 'context', text: '  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;' },
        { type: 'del', text: '- document.querySelectorAll(".reveal").forEach((el) => io.observe(el));' },
        { type: 'add', text: '+ if (reduced) {' },
        { type: 'add', text: '+   document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in-view"));' },
        { type: 'add', text: '+ } else { io.observe(entry); }' },
      ],
      appliedContent: MOTION_FILES[2].content,
      resolved: false,
    },
    editFiles: MOTION_FILES.map((f) => f.path).join(', '),
    editDb: 'projects(id,slug,fps_target), case_studies',
    editRoutes: '/, /work/:slug, /api/projects, /api/telemetry',
  },
  security: {
    id: 'security',
    kicker: 'Systems · Security',
    kickerTone: 'secondary',
    icon: 'terminal',
    title: 'Security & Systems',
    description: 'Terminal bio, lab writeups & architecture notes.',
    filesHint: '6 files · lib.rs',
    prompt: 'Build Security & Systems Engineer Portfolio with terminal bio, lab writeups, architecture notes, and schema.sql.',
    url: 'http://localhost:3000/sec-systems',
    badge: 'OK · Verified',
    previewDesc: 'Terminal bio, CVE & kernel lab writeups, architecture diagrams, and Postgres schema.sql index.',
    stat1Label: 'Lab Writeups',
    stat1Val: '14 Notes',
    stat2Label: 'Schema Tables',
    stat2Val: '2 Tables',
    workspaceArch: 'Security & Systems Portfolio: terminal bio, lab writeups, secret masking crate, and db/schema.sql.',
    focusFile: 'crates/mask/lib.rs',
    blueprint: {
      architecture: 'Static-first terminal bio, CVE/lab writeups index, Rust secret masking crate, and JSON-only proxy.',
      designSystem: MONO_DS,
      filePlan: SECURITY_FILES.map((f) => ({ path: f.path, delta: `+${f.content.split('\n').length}`, tone: 'add' as const })),
      dbSchema: [
        'lab_writeups (id, cve_ref, severity, published_at)',
        'systems_notes (id, title, diagram_uri, sha256)',
      ],
      routeScope: '/, /labs/:id, /advisories.json, /api/advisories',
    },
    tasks: [
      { id: 't1', label: 'Scaffold terminal bio & advisory index', status: 'Verified' },
      { id: 't2', label: 'Implement crates/mask/lib.rs redactor', status: 'Building' },
      { id: 't3', label: 'Verify JSON-only Go proxy headers', status: 'Todo' },
      { id: 't4', label: 'Seed lab_writeups SQL schema', status: 'Todo' },
    ],
    workspaceFiles: SECURITY_FILES,
    diffPatch: {
      filePath: 'crates/mask/lib.rs',
      header: '@@ -1,6 +1,11 @@ crates/mask/lib.rs',
      lines: [
        { type: 'context', text: '  pub fn mask_secret(raw: &str) -> String {' },
        { type: 'del', text: '-   return raw.to_string();' },
        { type: 'add', text: '+   if trimmed.len() <= 8 { return "••••••••".to_string(); }' },
        { type: 'add', text: '+   format!("{}••••••••{}", &trimmed[..4], &trimmed[trimmed.len() - 4..])' },
        { type: 'context', text: '  }' },
      ],
      appliedContent: SECURITY_FILES[1].content,
      resolved: false,
    },
    editFiles: SECURITY_FILES.map((f) => f.path).join(', '),
    editDb: 'lab_writeups(id,cve_ref,severity), systems_notes',
    editRoutes: '/, /labs/:id, /advisories.json, /api/advisories',
  },
  seo: {
    id: 'seo',
    kicker: 'Growth · SEO',
    kickerTone: 'tertiary',
    icon: 'trending_up',
    title: 'SEO & Growth Studio',
    description: 'Case study grid, audit checklist & JSON-LD snippets.',
    filesHint: '6 files · eval.py',
    prompt: 'Build SEO & Growth Studio Portfolio with case study grid, technical audit checklist, and JSON-LD snippets.',
    url: 'http://localhost:3000/seo-growth',
    badge: 'OK · 100 LH',
    previewDesc: 'Case study grid, Core Web Vitals technical audit checklist, and validated JSON-LD structured snippets.',
    stat1Label: 'Avg Organic Lift',
    stat1Val: '+142%',
    stat2Label: 'JSON-LD Schemas',
    stat2Val: '6 Valid',
    workspaceArch: 'SEO & Growth Studio Portfolio: case study grid, audit checklist, and JSON-LD validator.',
    focusFile: 'scripts/eval.py',
    blueprint: {
      architecture: 'Semantic HTML5 case study grid, Core Web Vitals audit checklist, and automated JSON-LD schema validation.',
      designSystem: MONO_DS,
      filePlan: SEO_FILES.map((f) => ({ path: f.path, delta: `+${f.content.split('\n').length}`, tone: 'add' as const })),
      dbSchema: [
        'case_studies (id, client, organic_lift_pct)',
        'audits (id, url, lcp_ms, jsonld_ok)',
      ],
      routeScope: '/, /case-studies, /sitemap.xml, /api/audits',
    },
    tasks: [
      { id: 't1', label: 'Build semantic case study grid', status: 'Verified' },
      { id: 't2', label: 'Add Core Web Vitals checklist', status: 'Building' },
      { id: 't3', label: 'Validate JSON-LD via scripts/eval.py', status: 'Todo' },
      { id: 't4', label: 'Generate dynamic /sitemap.xml', status: 'Todo' },
    ],
    workspaceFiles: SEO_FILES,
    diffPatch: {
      filePath: 'scripts/eval.py',
      header: '@@ -1,5 +1,8 @@ scripts/eval.py',
      lines: [
        { type: 'context', text: '  def validate_jsonld(schema: dict) -> bool:' },
        { type: 'del', text: '-     return True' },
        { type: 'add', text: '+     return "@context" in schema and "@type" in schema' },
        { type: 'add', text: '+ def audit_lcp(ms: int) -> str: return "PASS" if ms <= 2500 else "WARN"' },
      ],
      appliedContent: SEO_FILES[2].content,
      resolved: false,
    },
    editFiles: SEO_FILES.map((f) => f.path).join(', '),
    editDb: 'case_studies(id,client,organic_lift_pct), audits',
    editRoutes: '/, /case-studies, /sitemap.xml, /api/audits',
  },
};

export const INITIAL_BLUEPRINT: Blueprint = {
  architecture: 'Edge JSON error middleware, exponential 429 retry guard, and server-side connector redaction.',
  designSystem: MONO_DS,
  filePlan: [
    { path: 'server/routes/plan.ts', delta: '+64', tone: 'add' },
    { path: 'server/routes/build.ts', delta: '+82', tone: 'add' },
    { path: 'lib/fetchJsonSafe.js', delta: '~38', tone: 'mod' },
    { path: 'server/connectors.ts', delta: '+41', tone: 'add' },
  ],
  dbSchema: [
    'builds (id, status, latency_ms)',
    'connectors (id, kind, masked_uri)',
    'eval_runs (id, model, score)',
  ],
  routeScope: '/api/plan, /api/build, /api/connectors/test',
};

export const INITIAL_ENTRY_MESSAGES: ChatMessage[] = [];

export const INITIAL_WORKSPACE_MESSAGES: ChatMessage[] = [];

export const INITIAL_PLAN_TASKS: PlanTask[] = [
  { id: 't1', label: 'Wire /api/plan dynamic planner', status: 'Verified' },
  { id: 't2', label: 'Stream /api/build/stream NDJSON', status: 'Building' },
  { id: 't3', label: '429 Backoff guard', status: 'Todo' },
  { id: 't4', label: 'QA 404 JSON edge case', status: 'Blocked' },
];

export const INITIAL_FILES: WorkspaceFile[] = [
  {
    path: 'server/routes/plan.ts',
    name: 'plan.ts',
    langBadge: 'TS',
    langColor: 'primary',
    content: `export async function handlePlan(req: Request): Promise<Response> {
  try {
    const body = await req.json().catch(() => null);
    if (!body?.prompt) return jsonError(400, "INVALID_PAYLOAD", "Missing prompt");
    const plan = await forgePlanner.createPlan(body.prompt, body.model);
    return Response.json({ ok: true, plan }, { status: 200 });
  } catch (err) {
    return jsonError(500, "PLAN_FAILED", "Internal planner error");
  }
}`,
  },
  {
    path: 'server/routes/build.ts',
    name: 'build.ts',
    langBadge: 'TS',
    langColor: 'primary',
    content: `export async function handleBuild(req: Request): Promise<Response> {
  const rl = await rateLimiter.check(req);
  if (rl.limited) return jsonError(429, "RATE_LIMIT", "Cooldown active", rl.retryAfter);
  const artifact = await builder.compileWorkspace(await req.json());
  if (!artifact) return jsonError(404, "TARGET_NOT_FOUND", "No build target");
  return Response.json({ ok: true, artifact }, { status: 200 });
}`,
  },
  {
    path: 'lib/fetchJsonSafe.js',
    name: 'fetchJsonSafe.js',
    langBadge: 'JS',
    langColor: 'secondary',
    content: `export async function fetchJsonSafe(url, opts = {}, attempt = 0) {
  const res = await fetch(url, opts);
  const ct = res.headers.get("content-type") || "";
  if (res.status === 429 && attempt < 3) {
    const wait = Math.pow(2, attempt) * 1000;
    await new Promise(r => setTimeout(r, wait));
    return fetchJsonSafe(url, opts, attempt + 1);
  }
  if (!ct.includes("application/json")) {
    const snippet = (await res.text()).slice(0, 200);
    throw new Error(\`HTTP \${res.status}: \${snippet}\`);
  }
  return { status: res.status, data: await res.json() };
}`,
  },
  {
    path: 'scripts/eval.py',
    name: 'eval.py',
    langBadge: 'PY',
    langColor: 'tertiary',
    content: `def score_patch(row: dict) -> float:
    """Deterministic AST check for offline Forge evals."""
    return 1.0 if row.get("expected_ast", "") in row.get("output", "") else 0.0

def validate_jsonld(schema: dict) -> bool:
    return "@context" in schema and "@type" in schema`,
  },
  {
    path: 'web/index.html',
    name: 'index.html',
    langBadge: 'HTML',
    langColor: 'primary',
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Forge API Gateway</title>
  </head>
  <body>
    <main id="forge-root">
      <h1>Forge API Gateway</h1>
      <p>Strict monochrome build · JSON-only error middleware active.</p>
    </main>
  </body>
</html>`,
  },
  {
    path: 'web/styles.css',
    name: 'styles.css',
    langBadge: 'CSS',
    langColor: 'tertiary',
    content: `:root {
  --forge-bg: #0A0A0A;
  --forge-surface: #1A1A1A;
  --forge-border: #2E2E2E;
  --forge-fg: #FFFFFF;
  --forge-muted: #A3A3A3;
}
body {
  background: var(--forge-bg);
  color: var(--forge-fg);
  font-family: "Lato", sans-serif;
}`,
  },
  {
    path: 'cmd/proxy/main.go',
    name: 'main.go',
    langBadge: 'GO',
    langColor: 'tertiary',
    content: `package main

import (
  "log"
  "net/http"
)

func main() {
  log.Println("Forge proxy :8080 (application/json error envelope)")
  http.ListenAndServe(":8080", nil)
}`,
  },
  {
    path: 'crates/mask/lib.rs',
    name: 'lib.rs',
    langBadge: 'RS',
    langColor: 'secondary',
    content: `pub fn mask_secret(s: &str) -> String {
    if s.len() <= 8 {
        return "••••••••".to_string();
    }
    let prefix = &s[..4];
    let suffix = &s[s.len() - 4..];
    format!("{}••••••••{}", prefix, suffix)
}`,
  },
  {
    path: 'db/schema.sql',
    name: 'schema.sql',
    langBadge: 'SQL',
    langColor: 'secondary',
    content: `CREATE TABLE builds (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  latency_ms INTEGER NOT NULL
);

CREATE TABLE connectors (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  masked_uri TEXT NOT NULL
);

CREATE TABLE eval_runs (
  id TEXT PRIMARY KEY,
  model TEXT NOT NULL,
  score REAL NOT NULL
);`,
  },
  {
    path: 'Dockerfile',
    name: 'Dockerfile',
    langBadge: 'DCK',
    langColor: 'outline',
    content: `FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "server.ts"]`,
  },
];

export const INITIAL_DIFF_PATCH: DiffPatch = {
  filePath: 'server/routes/plan.ts',
  header: '@@ -1,6 +1,9 @@ server/routes/plan.ts',
  lines: [
    { type: 'context', text: '  export async function handlePlan(req: Request) {' },
    { type: 'del', text: '-   if (!body?.prompt) return new Response("Bad", { status: 400 });' },
    { type: 'add', text: '+   if (!body?.prompt) return jsonError(400, "BAD_REQUEST", "Missing prompt");' },
    { type: 'add', text: '+   const plan = await forgePlanner.createPlan(body.prompt, body.model);' },
    { type: 'context', text: '    return Response.json({ ok: true, plan }, { status: 200 });' },
    { type: 'context', text: '  }' },
  ],
  appliedContent: `export async function handlePlan(req: Request): Promise<Response> {
  try {
    const body = await req.json().catch(() => null);
    if (!body?.prompt) return jsonError(400, "BAD_REQUEST", "Missing prompt");
    const plan = await forgePlanner.createPlan(body.prompt, body.model);
    return Response.json({ ok: true, plan }, { status: 200 });
  } catch (err) {
    return jsonError(500, "PLAN_FAILED", "Internal planner error");
  }
}`,
  resolved: false,
};

export const INITIAL_QA_CHECKS: QaCheckItem[] = [
  { id: 'qa-400', label: 'API 400 JSON-only', status: 'PASS', detail: 'Verified via /api/test/400' },
  { id: 'qa-404', label: 'API 404 NOT_FOUND', status: 'WARN', detail: 'Click Run All to probe /api/missing' },
  { id: 'qa-429', label: 'API 429 Exponential Backoff', status: 'PASS', detail: 'Retry 429 → 200 recovery ready' },
  { id: 'qa-500', label: 'API 500 No HTML Dump', status: 'PASS', detail: 'JSON envelope enforced' },
  { id: 'qa-mask', label: 'Connector Secrets Masked', status: 'PASS', detail: 'No raw secrets in GET /api/connectors' },
];

export function buildPreviewSrcDoc(activePreset: PresetId | 'default'): string {
  const baseStyles = `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #151314;
      color: #EDE5E5;
      font-family: -apple-system, BlinkMacSystemFont, "Lato", sans-serif;
      padding: 20px;
      line-height: 1.5;
    }
    .hdr { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; gap: 8px; }
    h1 { font-size: 18px; font-weight: 600; letter-spacing: -0.02em; color: #FFB2B7; }
    .badge {
      font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 999px;
      background: #005232; color: #9AF5C4; border: 1px solid #64DCA0; white-space: nowrap;
    }
    .desc { font-size: 12px; color: #D6C2C2; margin-bottom: 16px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
    .card {
      background: #211F20; border: 1px solid #5B4041; border-radius: 6px; padding: 10px 12px;
      transition: border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .card:hover { border-color: #FFB2B7; }
    .label { font-size: 11px; color: #A08C8C; margin-bottom: 4px; display: block; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; }
    .val { font-family: ui-monospace, monospace; font-size: 13px; color: #64DCA0; font-variant-numeric: tabular-nums; }
    .row {
      background: #1B191A; border: 1px solid #5B4041; border-radius: 6px; padding: 10px 12px;
      display: flex; justify-content: space-between; align-items: center; font-size: 12px; margin-bottom: 8px;
    }
    .mono { font-family: ui-monospace, monospace; font-size: 11px; color: #FFC640; }
    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .anim { animation: fadeUp 0.38s cubic-bezier(0.22, 1, 0.36, 1) both; }
    .anim-2 { animation: fadeUp 0.48s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both; }
    .btn {
      display: inline-block; margin-top: 6px; padding: 7px 14px; border-radius: 5px;
      background: #FF516A; color: #FFFFFF; font-size: 11px; font-weight: 700; border: 0; cursor: pointer;
      transition: background-color 160ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .btn:hover { background: #FFB2B7; color: #550016; }
    #ping-out { font-family: ui-monospace, monospace; font-size: 11px; color: #64DCA0; margin-top: 8px; }
  `;

  if (activePreset === 'motion') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${baseStyles}</style></head><body>
      <div class="hdr anim"><h1>Motion Dev Portfolio</h1><span class="badge">OK · 60fps</span></div>
      <p class="desc anim">Animated hero, staggered project cards, and IntersectionObserver scroll reveals (index.html, styles.css, motion.js).</p>
      <div class="grid anim-2">
        <div class="card"><span class="label">Hero Reveal</span><span class="val">16.6ms</span></div>
        <div class="card"><span class="label">Bundle Size</span><span class="val">4.2 KB</span></div>
      </div>
      <div class="row anim-2"><span>Kinetic Grid System</span><span class="mono">CSS + IO</span></div>
      <div class="row anim-2"><span>Reduced Motion Guard</span><span class="val">ACTIVE</span></div>
      <button class="btn anim-2" onclick="document.getElementById('ping-out').textContent='Choreographed 3 scroll layers @ 60fps';">Replay Keyframes</button>
      <div id="ping-out"></div>
    </body></html>`;
  }

  if (activePreset === 'security') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${baseStyles}</style></head><body>
      <div class="hdr anim"><h1>Security &amp; Systems</h1><span class="badge">OK · Verified</span></div>
      <p class="desc anim">Terminal bio, CVE &amp; kernel lab writeups, architecture diagrams, and Postgres schema.sql index.</p>
      <div class="grid anim-2">
        <div class="card"><span class="label">Lab Writeups</span><span class="val">14 Notes</span></div>
        <div class="card"><span class="label">Schema Tables</span><span class="val">2 Tables</span></div>
      </div>
      <div class="row anim-2"><span class="mono">$ whoami</span><span class="val">systems_sec</span></div>
      <div class="row anim-2"><span>crates/mask/lib.rs</span><span class="mono">redacted</span></div>
      <button class="btn anim-2" onclick="document.getElementById('ping-out').textContent='Advisory index verified · 0 raw secrets exposed';">Run Advisory Check</button>
      <div id="ping-out"></div>
    </body></html>`;
  }

  if (activePreset === 'seo') {
    return `<!doctype html><html><head><meta charset="utf-8"><style>${baseStyles}</style></head><body>
      <div class="hdr anim"><h1>SEO &amp; Growth Studio</h1><span class="badge">OK · 100 LH</span></div>
      <p class="desc anim">Case study grid, Core Web Vitals technical audit checklist, and validated JSON-LD structured snippets.</p>
      <div class="grid anim-2">
        <div class="card"><span class="label">Avg Organic Lift</span><span class="val">+142%</span></div>
        <div class="card"><span class="label">JSON-LD Schemas</span><span class="val">6 Valid</span></div>
      </div>
      <div class="row anim-2"><span>Core Web Vitals (LCP)</span><span class="val">1.1s</span></div>
      <div class="row anim-2"><span>Structured Data Audit</span><span class="val">PASS</span></div>
      <button class="btn anim-2" onclick="document.getElementById('ping-out').textContent='JSON-LD @context & @type valid across 6 routes';">Validate JSON-LD</button>
      <div id="ping-out"></div>
    </body></html>`;
  }

  return `<!doctype html><html><head><meta charset="utf-8"><style>${baseStyles}</style></head><body>
    <div class="hdr anim"><h1>Forge Studio</h1><span class="badge">OK · Ready</span></div>
    <p class="desc anim">Strict monochrome build environment. JSON-only error middleware active across /api/plan and /api/build/stream.</p>
    <div class="grid anim-2">
      <div class="card"><span class="label">POST /api/plan</span><span class="val">Dynamic</span></div>
      <div class="card"><span class="label">POST /api/build/stream</span><span class="val">NDJSON</span></div>
    </div>
    <div class="row anim-2"><span>Content-Type Guard</span><span class="mono">application/json</span></div>
    <div class="row anim-2"><span>429 Backoff Policy</span><span class="mono">2^n * 1000ms</span></div>
    <button class="btn anim-2" onclick="document.getElementById('ping-out').textContent='Sandbox preview interactive · HTTP 200 OK';">Test Sandbox Event</button>
    <div id="ping-out"></div>
  </body></html>`;
}
