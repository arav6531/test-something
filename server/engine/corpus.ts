// ---------------------------------------------------------------------------
// Forge Engine v1 — Built-in Multi-Domain Training Corpus (28 blueprints)
// Native · Offline · Strict erasable TypeScript syntax for Node 22 & tsx.
// ---------------------------------------------------------------------------

export type CorpusDomain =
  | 'portfolio'
  | 'saas'
  | 'ecommerce'
  | 'api'
  | 'booking'
  | 'docs'
  | 'dashboard'
  | 'cli';

export interface CorpusBlueprint {
  id: string;
  title: string;
  domain: CorpusDomain;
  keywords: string[];
  summary: string;
  routes: string[];
  sqlSchemas: string[];
  sampleRows: Array<Record<string, string | number | boolean>>;
  componentWeights: Record<string, number>;
  recommendedLangs: Array<'ts' | 'js' | 'py' | 'go' | 'rs' | 'sql' | 'css'>;
}

export const TRAINING_CORPUS: CorpusBlueprint[] = [
  // --- PORTFOLIO (4) ---
  {
    id: 'corpus_port_motion',
    title: 'Motion Dev Portfolio',
    domain: 'portfolio',
    keywords: ['motion', 'scroll', 'reveal', 'animation', 'creative', 'developer', 'portfolio', 'webgl'],
    summary: 'Editorial portfolio with choreographed scroll reveals, bento case studies, and validated contact intake.',
    routes: ['/', '/work/:slug', '/api/projects', '/api/contact'],
    sqlSchemas: ['projects (id, slug, title, stack, featured)', 'inquiries (id, email, message, created_at)'],
    sampleRows: [
      { id: 'prj_01', slug: 'kinetic-type', stack: 'TS/CSS', featured: true },
      { id: 'prj_02', slug: 'shader-lab', stack: 'GLSL/TS', featured: true },
    ],
    componentWeights: { 'hero-motion': 42, 'bento-grid': 36, 'case-study-grid': 22, 'form-validated': 18, 'json-error-guard': 16 },
    recommendedLangs: ['ts', 'css', 'sql'],
  },
  {
    id: 'corpus_port_security',
    title: 'Security & Systems Researcher',
    domain: 'portfolio',
    keywords: ['security', 'systems', 'cve', 'rust', 'advisory', 'terminal', 'exploit', 'audit'],
    summary: 'Terminal-style bio, CVE advisory log, authenticated vault notes, and hardened JSON error guard.',
    routes: ['/', '/advisories', '/api/advisories', '/api/auth/verify'],
    sqlSchemas: ['advisories (id, cve_id, severity, patched_at)', 'audit_logs (id, actor, action, created_at)'],
    sampleRows: [
      { id: 'adv_1', cve_id: 'CVE-2026-1042', severity: 'HIGH', patched_at: '2026-10-12' },
      { id: 'adv_2', cve_id: 'CVE-2026-0881', severity: 'MED', patched_at: '2026-09-04' },
    ],
    componentWeights: { 'terminal-bio': 46, 'auth-gate': 30, 'data-table': 20, 'json-error-guard': 22, 'sqlite-store': 18 },
    recommendedLangs: ['rs', 'ts', 'sql'],
  },
  {
    id: 'corpus_port_seo',
    title: 'SEO & Growth Studio',
    domain: 'portfolio',
    keywords: ['seo', 'growth', 'studio', 'json-ld', 'sitemap', 'case study', 'agency', 'audit'],
    summary: 'Case-study showcase grid with structured JSON-LD metadata, conversion funnel benchmarks, and intake form.',
    routes: ['/', '/cases/:slug', '/sitemap.xml', '/api/leads'],
    sqlSchemas: ['case_studies (id, slug, client, lift_pct)', 'leads (id, email, website, created_at)'],
    sampleRows: [
      { id: 'cs_01', slug: 'acme-search', client: 'Acme', lift_pct: 148 },
      { id: 'cs_02', slug: 'kilo-docs', client: 'Kilo', lift_pct: 92 },
    ],
    componentWeights: { 'case-study-grid': 44, 'hero-motion': 26, 'bento-grid': 22, 'form-validated': 18, 'sqlite-store': 14 },
    recommendedLangs: ['ts', 'css', 'sql'],
  },
  {
    id: 'corpus_port_architect',
    title: 'Product Designer Archive',
    domain: 'portfolio',
    keywords: ['designer', 'archive', 'gallery', 'photography', 'resume', 'cv', 'minimal'],
    summary: 'Clean typographic archive showcasing selected systems, timelines, and press links.',
    routes: ['/', '/archive', '/cv', '/api/items'],
    sqlSchemas: ['archive_items (id, year, title, medium, url)'],
    sampleRows: [
      { id: 'arc_1', year: 2026, title: 'Forge Design System', medium: 'UI' },
      { id: 'arc_2', year: 2025, title: 'Signal Grid', medium: 'Web' },
    ],
    componentWeights: { 'bento-grid': 36, 'hero-motion': 30, 'case-study-grid': 24, 'crud-rest': 14 },
    recommendedLangs: ['ts', 'css'],
  },

  // --- SAAS (4) ---
  {
    id: 'corpus_saas_billing',
    title: 'B2B SaaS with Subscriptions',
    domain: 'saas',
    keywords: ['saas', 'pricing', 'subscription', 'billing', 'stripe', 'webhook', 'auth', 'teams'],
    summary: 'Multi-tier pricing matrix, session auth gate, billing webhook relay, and customer usage table.',
    routes: ['/', '/pricing', '/dashboard', '/api/auth/session', '/api/webhooks/billing'],
    sqlSchemas: ['workspaces (id, name, plan, seats)', 'subscriptions (id, workspace_id, status, renewal_at)', 'webhook_events (id, provider, status, received_at)'],
    sampleRows: [
      { id: 'ws_1', name: 'Northstar Ops', plan: 'PRO', seats: 12 },
      { id: 'ws_2', name: 'Vector Lab', plan: 'TEAM', seats: 28 },
    ],
    componentWeights: { 'pricing-table': 44, 'auth-gate': 34, 'webhook-relay': 34, 'data-table': 24, 'sqlite-store': 22 },
    recommendedLangs: ['ts', 'sql', 'js'],
  },
  {
    id: 'corpus_saas_crm',
    title: 'Lightweight CRM & Pipeline',
    domain: 'saas',
    keywords: ['crm', 'leads', 'pipeline', 'sales', 'contacts', 'deals', 'saas'],
    summary: 'Deal pipeline board, searchable contact directory, validated intake forms, and REST CRUD endpoints.',
    routes: ['/', '/contacts', '/deals', '/api/deals', '/api/contacts'],
    sqlSchemas: ['contacts (id, name, email, stage)', 'deals (id, title, value_cents, status)'],
    sampleRows: [
      { id: 'dl_1', title: 'Annual Renewal', value_cents: 2400000, status: 'NEGOTIATION' },
      { id: 'dl_2', title: 'Starter Seat Pack', value_cents: 480000, status: 'WON' },
    ],
    componentWeights: { 'data-table': 40, 'crud-rest': 34, 'form-validated': 26, 'auth-gate': 24, 'sqlite-store': 24 },
    recommendedLangs: ['ts', 'sql'],
  },
  {
    id: 'corpus_saas_waitlist',
    title: 'SaaS Launch & Waitlist Portal',
    domain: 'saas',
    keywords: ['launch', 'waitlist', 'beta', 'early access', 'referral', 'saas', 'landing'],
    summary: 'Motion hero banner, tier preview, validated waitlist signup with duplicate protection, and referral tracking.',
    routes: ['/', '/waitlist', '/pricing', '/api/waitlist'],
    sqlSchemas: ['waitlist (id, email, referral_code, created_at)'],
    sampleRows: [
      { id: 'wl_1', email: 'dev@example.com', referral_code: 'FORGE-1', created_at: '2026-12-01' },
    ],
    componentWeights: { 'hero-motion': 36, 'pricing-table': 30, 'form-validated': 36, 'sqlite-store': 18 },
    recommendedLangs: ['ts', 'css', 'sql'],
  },
  {
    id: 'corpus_saas_audit',
    title: 'Team RBAC & Audit Console',
    domain: 'saas',
    keywords: ['rbac', 'roles', 'permissions', 'audit', 'sso', 'enterprise', 'admin', 'saas'],
    summary: 'Role-gated workspace settings, SSO token verifier, event log explorer, and strict JSON error envelopes.',
    routes: ['/admin', '/roles', '/api/roles', '/api/audit'],
    sqlSchemas: ['users (id, email, role, active)', 'role_events (id, actor, action, target)'],
    sampleRows: [
      { id: 'usr_1', email: 'ops@forge.local', role: 'ADMIN', active: true },
    ],
    componentWeights: { 'auth-gate': 42, 'data-table': 34, 'json-error-guard': 28, 'sqlite-store': 22 },
    recommendedLangs: ['ts', 'go', 'sql'],
  },

  // --- ECOMMERCE (4) ---
  {
    id: 'corpus_ecom_store',
    title: 'Headless Storefront & Checkout',
    domain: 'ecommerce',
    keywords: ['ecommerce', 'e-commerce', 'store', 'shop', 'cart', 'checkout', 'products', 'catalog'],
    summary: 'Product bento grid, tiered bundles, validated checkout form, and order webhook relay.',
    routes: ['/', '/products/:slug', '/cart', '/checkout', '/api/orders', '/api/webhooks/orders'],
    sqlSchemas: ['products (id, sku, name, price_cents, stock)', 'orders (id, email, total_cents, status)'],
    sampleRows: [
      { id: 'sku_101', sku: 'FG-KB-01', name: 'Tactile Deck', price_cents: 18900, stock: 42 },
      { id: 'sku_102', sku: 'FG-DP-02', name: 'Desk Mat', price_cents: 4500, stock: 120 },
    ],
    componentWeights: { 'bento-grid': 40, 'form-validated': 36, 'pricing-table': 26, 'webhook-relay': 30, 'sqlite-store': 24 },
    recommendedLangs: ['ts', 'sql', 'css'],
  },
  {
    id: 'corpus_ecom_digital',
    title: 'Digital Downloads Marketplace',
    domain: 'ecommerce',
    keywords: ['marketplace', 'digital', 'downloads', 'license', 'templates', 'store', 'payment'],
    summary: 'Filterable catalog of digital assets with license-key issuance, order history table, and webhooks.',
    routes: ['/', '/items/:id', '/licenses', '/api/licenses', '/api/webhooks/payments'],
    sqlSchemas: ['assets (id, title, price_cents, license)', 'licenses (id, asset_id, key_hash, buyer_email)'],
    sampleRows: [
      { id: 'ast_1', title: 'UI Kit Pro', price_cents: 4900, license: 'MIT' },
    ],
    componentWeights: { 'bento-grid': 34, 'data-table': 28, 'auth-gate': 26, 'webhook-relay': 32, 'sqlite-store': 22 },
    recommendedLangs: ['ts', 'sql'],
  },
  {
    id: 'corpus_ecom_inventory',
    title: 'Inventory & Fulfillment Ops',
    domain: 'ecommerce',
    keywords: ['inventory', 'warehouse', 'fulfillment', 'sku', 'orders', 'shipping', 'ecommerce'],
    summary: 'Real-time SKU stock table, reorder threshold alerts, shipment tracking CRUD, and CSV exports.',
    routes: ['/inventory', '/shipments', '/api/skus', '/api/shipments'],
    sqlSchemas: ['skus (id, code, qty, reorder_at)', 'shipments (id, order_id, carrier, status)'],
    sampleRows: [
      { id: 's_1', code: 'FG-009', qty: 14, reorder_at: 20 },
    ],
    componentWeights: { 'data-table': 44, 'crud-rest': 34, 'sqlite-store': 26, 'sse-stream': 18 },
    recommendedLangs: ['ts', 'py', 'sql'],
  },
  {
    id: 'corpus_ecom_subbox',
    title: 'Subscription Box Portal',
    domain: 'ecommerce',
    keywords: ['subscription', 'box', 'monthly', 'member', 'ecommerce', 'checkout', 'renewal'],
    summary: 'Plan configurator, shipping address form, recurring billing webhook handler, and member portal.',
    routes: ['/', '/plans', '/account', '/api/subscriptions', '/api/webhooks/renewal'],
    sqlSchemas: ['plans (id, name, cadence, price_cents)', 'members (id, email, plan_id, next_ship)'],
    sampleRows: [
      { id: 'pln_m', name: 'Monthly Drop', cadence: 'monthly', price_cents: 3900 },
    ],
    componentWeights: { 'pricing-table': 40, 'form-validated': 32, 'webhook-relay': 30, 'auth-gate': 26 },
    recommendedLangs: ['ts', 'sql'],
  },

  // --- API GATEWAY (4) ---
  {
    id: 'corpus_api_gateway',
    title: 'REST API Gateway & Rate Limiter',
    domain: 'api',
    keywords: ['api', 'rest', 'gateway', 'rate limit', '429', 'json', 'endpoint', 'proxy', 'backend'],
    summary: 'Hardened Express gateway with JSON-only 400/404/429/500 envelopes, API key masking, and request logs.',
    routes: ['/api/health', '/api/items', '/api/items/:id', '/docs/openapi.json'],
    sqlSchemas: ['api_items (id, name, status, updated_at)', 'request_logs (id, method, route, status, latency_ms)'],
    sampleRows: [
      { id: 'req_1', method: 'POST', route: '/api/items', status: 200, latency_ms: 42 },
      { id: 'req_2', method: 'GET', route: '/api/missing', status: 404, latency_ms: 6 },
    ],
    componentWeights: { 'json-error-guard': 48, 'crud-rest': 38, 'sqlite-store': 26, 'auth-gate': 22, 'sse-stream': 18 },
    recommendedLangs: ['ts', 'go', 'sql'],
  },
  {
    id: 'corpus_api_sse',
    title: 'NDJSON / SSE Streaming Broker',
    domain: 'api',
    keywords: ['sse', 'stream', 'ndjson', 'realtime', 'events', 'pubsub', 'ticker', 'api'],
    summary: 'Chunked NDJSON and Server-Sent Events hub with heartbeat keepalives, reconnect hints, and metrics.',
    routes: ['/api/events/stream', '/api/events/publish', '/api/health'],
    sqlSchemas: ['stream_events (id, channel, payload, emitted_at)'],
    sampleRows: [
      { id: 'ev_1', channel: 'builds', payload: '{"step":1}', emitted_at: '2026-12-27T02:00:00Z' },
    ],
    componentWeights: { 'sse-stream': 48, 'json-error-guard': 34, 'crud-rest': 24, 'data-table': 18 },
    recommendedLangs: ['ts', 'go', 'rs'],
  },
  {
    id: 'corpus_api_webhooks',
    title: 'Signed Webhook Relay Service',
    domain: 'api',
    keywords: ['webhook', 'hmac', 'signature', 'retry', 'dead letter', 'relay', 'api'],
    summary: 'HMAC-verified webhook receiver with exponential retry queue, dead-letter inspection, and replay route.',
    routes: ['/api/webhooks/:provider', '/api/deliveries', '/api/deliveries/:id/replay'],
    sqlSchemas: ['webhook_deliveries (id, provider, status, attempts, latency_ms)'],
    sampleRows: [
      { id: 'wh_1', provider: 'stripe', status: 'DELIVERED', attempts: 1, latency_ms: 88 },
    ],
    componentWeights: { 'webhook-relay': 48, 'json-error-guard': 34, 'data-table': 24, 'sqlite-store': 24 },
    recommendedLangs: ['ts', 'py', 'sql'],
  },
  {
    id: 'corpus_api_worker',
    title: 'Python FastAPI Data Microservice',
    domain: 'api',
    keywords: ['python', 'fastapi', 'etl', 'batch', 'pipeline', 'worker', 'api', 'csv'],
    summary: 'Batch ingestion endpoint with strict schema validation, job status polling, and SQL audit trail.',
    routes: ['/api/jobs', '/api/jobs/:id', '/api/health'],
    sqlSchemas: ['jobs (id, kind, rows_processed, status, created_at)'],
    sampleRows: [
      { id: 'job_1', kind: 'csv_ingest', rows_processed: 4200, status: 'DONE' },
    ],
    componentWeights: { 'crud-rest': 36, 'json-error-guard': 34, 'sqlite-store': 28, 'data-table': 20 },
    recommendedLangs: ['py', 'sql', 'ts'],
  },

  // --- BOOKING (3) ---
  {
    id: 'corpus_book_clinic',
    title: 'Appointment & Clinic Scheduler',
    domain: 'booking',
    keywords: ['booking', 'appointment', 'schedule', 'calendar', 'reservation', 'clinic', 'slot'],
    summary: 'Validated booking intake, live slot conflict checks, staff schedule table, and confirmation webhooks.',
    routes: ['/', '/slots', '/bookings', '/api/slots', '/api/bookings'],
    sqlSchemas: ['slots (id, starts_at, provider, reserved)', 'bookings (id, slot_id, guest_email, status)'],
    sampleRows: [
      { id: 'sl_1', starts_at: '2026-12-28T10:00Z', provider: 'Dr. Lin', reserved: false },
    ],
    componentWeights: { 'form-validated': 42, 'data-table': 34, 'auth-gate': 26, 'webhook-relay': 26, 'sqlite-store': 26 },
    recommendedLangs: ['ts', 'sql'],
  },
  {
    id: 'corpus_book_venue',
    title: 'Room & Coworking Desk Booking',
    domain: 'booking',
    keywords: ['desk', 'room', 'coworking', 'venue', 'hotel', 'booking', 'reserve'],
    summary: 'Availability grid, reservation pricing breakdown, conflict-free SQL booking table, and email relay.',
    routes: ['/', '/rooms', '/reserve', '/api/rooms', '/api/reservations'],
    sqlSchemas: ['rooms (id, name, capacity, rate_cents)', 'reservations (id, room_id, date, guest_name)'],
    sampleRows: [
      { id: 'rm_a', name: 'Studio A', capacity: 8, rate_cents: 6500 },
    ],
    componentWeights: { 'bento-grid': 30, 'form-validated': 38, 'pricing-table': 24, 'data-table': 26, 'sqlite-store': 24 },
    recommendedLangs: ['ts', 'sql'],
  },
  {
    id: 'corpus_book_events',
    title: 'Workshop & Event Ticketing',
    domain: 'booking',
    keywords: ['event', 'workshop', 'ticket', 'rsvp', 'conference', 'booking', 'seats'],
    summary: 'Agenda cards, ticket tier selector, validated RSVP form, and webhook check-in scanner.',
    routes: ['/', '/agenda', '/rsvp', '/api/rsvp', '/api/tickets'],
    sqlSchemas: ['tickets (id, tier, price_cents, remaining)', 'rsvps (id, email, ticket_id, checked_in)'],
    sampleRows: [
      { id: 'tk_1', tier: 'General', price_cents: 9900, remaining: 34 },
    ],
    componentWeights: { 'pricing-table': 32, 'form-validated': 36, 'webhook-relay': 24, 'data-table': 20 },
    recommendedLangs: ['ts', 'sql', 'css'],
  },

  // --- DOCS (3) ---
  {
    id: 'corpus_docs_portal',
    title: 'Developer Docs & API Reference',
    domain: 'docs',
    keywords: ['docs', 'documentation', 'reference', 'guide', 'markdown', 'sdk', 'wiki'],
    summary: 'Structured documentation grid, search-ready article metadata, interactive endpoint samples, and RSS.',
    routes: ['/', '/docs/:slug', '/api/docs', '/sitemap.xml'],
    sqlSchemas: ['doc_pages (id, slug, section, title, updated_at)'],
    sampleRows: [
      { id: 'doc_1', slug: 'quickstart', section: 'Start', title: 'Quickstart', updated_at: '2026-12-20' },
    ],
    componentWeights: { 'case-study-grid': 42, 'terminal-bio': 24, 'crud-rest': 22, 'json-error-guard': 20, 'sqlite-store': 16 },
    recommendedLangs: ['ts', 'js', 'css'],
  },
  {
    id: 'corpus_docs_blog',
    title: 'Editorial Blog & Newsletter',
    domain: 'docs',
    keywords: ['blog', 'cms', 'article', 'newsletter', 'editorial', 'writing', 'posts'],
    summary: 'High-readability article index, category taxonomy, validated newsletter signup, and post API.',
    routes: ['/', '/posts/:slug', '/subscribe', '/api/posts', '/api/subscribe'],
    sqlSchemas: ['posts (id, slug, title, tag, published_at)', 'subscribers (id, email, confirmed)'],
    sampleRows: [
      { id: 'p_1', slug: 'zero-downtime-json', title: 'JSON-Only APIs', tag: 'Engineering', published_at: '2026-12-10' },
    ],
    componentWeights: { 'case-study-grid': 40, 'form-validated': 28, 'hero-motion': 22, 'sqlite-store': 18 },
    recommendedLangs: ['ts', 'css', 'sql'],
  },
  {
    id: 'corpus_docs_changelog',
    title: 'Release Notes & Changelog Hub',
    domain: 'docs',
    keywords: ['changelog', 'releases', 'notes', 'roadmap', 'version', 'docs'],
    summary: 'Chronological release timeline, RSS feed, tag filtering, and webhook notifier for new tags.',
    routes: ['/', '/releases/:ver', '/rss.xml', '/api/releases'],
    sqlSchemas: ['releases (id, version, summary, shipped_at)'],
    sampleRows: [
      { id: 'rel_1', version: 'v1.4.0', summary: 'Streaming NDJSON builds', shipped_at: '2026-12-26' },
    ],
    componentWeights: { 'data-table': 28, 'case-study-grid': 32, 'webhook-relay': 20, 'sqlite-store': 16 },
    recommendedLangs: ['ts', 'sql'],
  },

  // --- DASHBOARD (3) ---
  {
    id: 'corpus_dash_analytics',
    title: 'Realtime KPI & Metrics Dashboard',
    domain: 'dashboard',
    keywords: ['dashboard', 'analytics', 'kpi', 'metrics', 'chart', 'report', 'monitoring', 'ops'],
    summary: 'Live metric cards, sortable data table, SSE telemetry stream, and read-only SQL query runner.',
    routes: ['/', '/metrics', '/api/metrics', '/api/metrics/stream'],
    sqlSchemas: ['metrics_daily (id, metric, value, day)', 'alerts (id, rule, severity, triggered_at)'],
    sampleRows: [
      { id: 'm_1', metric: 'p95_ms', value: 118, day: '2026-12-27' },
      { id: 'm_2', metric: 'ok_rate', value: 99.6, day: '2026-12-27' },
    ],
    componentWeights: { 'data-table': 46, 'sse-stream': 32, 'auth-gate': 26, 'sqlite-store': 26, 'json-error-guard': 20 },
    recommendedLangs: ['ts', 'sql', 'py'],
  },
  {
    id: 'corpus_dash_finance',
    title: 'Spend & Invoice Ops Console',
    domain: 'dashboard',
    keywords: ['finance', 'invoice', 'ledger', 'budget', 'expense', 'dashboard', 'accounting'],
    summary: 'Filterable ledger table, approval status controls, validated expense form, and CSV export endpoint.',
    routes: ['/', '/invoices', '/expenses', '/api/invoices', '/api/expenses'],
    sqlSchemas: ['invoices (id, vendor, amount_cents, status)', 'expenses (id, category, amount_cents, submitted_by)'],
    sampleRows: [
      { id: 'inv_1', vendor: 'Cloud Compute', amount_cents: 41200, status: 'PAID' },
    ],
    componentWeights: { 'data-table': 44, 'form-validated': 28, 'auth-gate': 28, 'crud-rest': 26, 'sqlite-store': 24 },
    recommendedLangs: ['ts', 'sql'],
  },
  {
    id: 'corpus_dash_qa',
    title: 'QA Evaluation & Status Board',
    domain: 'dashboard',
    keywords: ['qa', 'eval', 'tests', 'status', 'uptime', 'health', 'dashboard', 'checks'],
    summary: 'Pass/warn/fail check matrix, live stream runner, latency percentiles table, and incident log.',
    routes: ['/qa', '/incidents', '/api/qa/run', '/api/incidents'],
    sqlSchemas: ['eval_runs (id, model, score, latency_ms)', 'incidents (id, service, state, started_at)'],
    sampleRows: [
      { id: 'ev_1', model: 'forge-engine-v1', score: 0.96, latency_ms: 82 },
    ],
    componentWeights: { 'data-table': 38, 'sse-stream': 28, 'json-error-guard': 30, 'sqlite-store': 22 },
    recommendedLangs: ['ts', 'sql', 'go'],
  },

  // --- CLI (3) ---
  {
    id: 'corpus_cli_scanner',
    title: 'Rust CLI Security Scanner',
    domain: 'cli',
    keywords: ['cli', 'terminal', 'command line', 'rust', 'scanner', 'linter', 'tool', 'binary'],
    summary: 'Terminal showcase page, install command copy, JSON report schema viewer, and binary release API.',
    routes: ['/', '/install', '/api/releases', '/api/report/validate'],
    sqlSchemas: ['cli_releases (id, target, version, sha256)'],
    sampleRows: [
      { id: 'cr_1', target: 'x86_64-linux', version: '1.2.0', sha256: 'a91f...c2d0' },
    ],
    componentWeights: { 'terminal-bio': 48, 'case-study-grid': 22, 'json-error-guard': 26, 'crud-rest': 16 },
    recommendedLangs: ['rs', 'ts', 'sql'],
  },
  {
    id: 'corpus_cli_codegen',
    title: 'Node / TS Scaffolding CLI',
    domain: 'cli',
    keywords: ['scaffold', 'generator', 'codegen', 'cli', 'template', 'npx', 'developer tool'],
    summary: 'Interactive template catalog, CLI flag table, starter archive generator, and JSON validation API.',
    routes: ['/', '/templates', '/api/templates', '/api/generate'],
    sqlSchemas: ['templates (id, name, lang, license, version)'],
    sampleRows: [
      { id: 'tpl_1', name: 'express-json-api', lang: 'ts', license: 'MIT', version: '1.0.0' },
    ],
    componentWeights: { 'terminal-bio': 42, 'bento-grid': 24, 'crud-rest': 26, 'json-error-guard': 24 },
    recommendedLangs: ['ts', 'js', 'sql'],
  },
  {
    id: 'corpus_cli_dbtool',
    title: 'Go SQL Migration Runner',
    domain: 'cli',
    keywords: ['migration', 'sql', 'database', 'go', 'golang', 'cli', 'schema', 'backup'],
    summary: 'Migration diff preview, schema table inspector, rollback runbook, and health check endpoint.',
    routes: ['/', '/migrations', '/api/migrations', '/api/health'],
    sqlSchemas: ['schema_migrations (id, version, checksum, applied_at)'],
    sampleRows: [
      { id: 'mg_1', version: '0001_init', checksum: '8e2a...11f0', applied_at: '2026-12-27' },
    ],
    componentWeights: { 'terminal-bio': 36, 'data-table': 28, 'sqlite-store': 32, 'json-error-guard': 24 },
    recommendedLangs: ['go', 'sql', 'ts'],
  },
];

export interface CorpusMatch {
  blueprint: CorpusBlueprint;
  score: number;
  matchedKeywords: string[];
}

export function matchTrainingCorpus(prompt: string, domainHint?: string): CorpusMatch[] {
  const lower = prompt.toLowerCase();
  const matches = TRAINING_CORPUS.map((bp) => {
    const matchedKeywords = bp.keywords.filter((kw) => lower.includes(kw));
    let score = matchedKeywords.length * 18;
    if (domainHint && bp.domain === domainHint) {
      score += 24;
    }
    if (lower.includes(bp.title.toLowerCase())) {
      score += 30;
    }
    return { blueprint: bp, score, matchedKeywords };
  });

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, 3);
}
