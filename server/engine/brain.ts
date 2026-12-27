// ---------------------------------------------------------------------------
// Forge Engine v1 — Deterministic Decision Brain (No External AI APIs)
// Strict erasable TypeScript syntax for Node 22 native TS & tsx compatibility.
// ---------------------------------------------------------------------------
import { COMPONENT_REGISTRY } from './components.ts';
import type { RegistryComponent } from './components.ts';
import { matchTrainingCorpus, TRAINING_CORPUS } from './corpus.ts';
import { queryStackV2Index } from './stackV2Index.ts';
import { renderRichPreviewApp } from './previewTemplates.ts';
import { expandSynonyms, matchLearnedRecipe } from './learnedRecipes.ts';

export interface ParsedPromptIntent {
  domain: string;
  domainTitle: string;
  features: string[];
  pageCount: number;
  needsAuth: boolean;
  needsDb: boolean;
  needsStreaming: boolean;
  complexity: 'low' | 'medium' | 'high';
}

export interface ScoredComponentDecision {
  id: string;
  name: string;
  category: 'ui' | 'api' | 'data';
  score: number;
  reason: string;
  routes: string[];
  sqlTables: string[];
  dependencies: string[];
}

export interface CorpusMatchSummary {
  id: string;
  title: string;
  domain: string;
  score: number;
  matchedKeywords: string[];
}

export interface StackV2RefSummary {
  id: string;
  source: 'stack-v2-curated';
  lang: string;
  license: string;
  tags: string[];
  snippet: string;
}

export interface LearnedRecipeMatchSummary {
  id: string;
  prompt: string;
  domain: string;
  score: number;
  matchedTerms: string[];
}

export interface PlanDecision {
  intent: ParsedPromptIntent;
  chosen: ScoredComponentDecision[];
  alternatives: ScoredComponentDecision[];
  dependencies: string[];
  totalScore: number;
  corpusMatches?: CorpusMatchSummary[];
  stackV2Refs?: StackV2RefSummary[];
  learnedRecipeMatch?: LearnedRecipeMatchSummary | null;
  synonymHits?: string[];
}

export interface EnginePlanOutput {
  engine: string;
  domain: string;
  decision: PlanDecision;
  thinking: {
    durationSec: string;
    steps: string[];
  };
  summary: string;
  blueprint: {
    architecture: string;
    designSystem: string;
    filePlan: Array<{ path: string; delta: string; tone: 'add' | 'mod' }>;
    dbSchema: string[];
    routeScope: string;
  };
  tasks: Array<{ id: string; label: string; status: 'Verified' | 'Building' | 'Todo' | 'Blocked' }>;
}

const STOP_WORDS = new Set([
  'build', 'make', 'create', 'app', 'web', 'website', 'with', 'for', 'the', 'and',
  'that', 'this', 'from', 'into', 'using', 'please', 'need', 'want', 'full', 'simple',
]);

function detectDomain(lower: string, presetId?: string): { domain: string; domainTitle: string } {
  if (presetId === 'motion' || (lower.includes('motion') && lower.includes('portfolio'))) {
    return { domain: 'motion', domainTitle: 'Motion Dev Portfolio' };
  }
  if (presetId === 'security' || lower.includes('security') || lower.includes('cve') || (lower.includes('systems') && lower.includes('portfolio'))) {
    return { domain: 'security', domainTitle: 'Security & Systems' };
  }
  if (presetId === 'seo' || (lower.includes('seo') && !/(docs|documentation)/.test(lower)) || lower.includes('growth') || lower.includes('json-ld')) {
    return { domain: 'seo', domainTitle: 'SEO & Growth Studio' };
  }
  if (/(ecommerce|e-commerce|shop|store|cart|checkout|marketplace)/.test(lower)) {
    return { domain: 'ecommerce', domainTitle: 'E-Commerce Storefront' };
  }
  if (/(saas|subscription|billing|pricing|membership)/.test(lower)) {
    return { domain: 'saas', domainTitle: 'SaaS Application' };
  }
  if (/(booking|appointment|schedule|reservation|calendar)/.test(lower)) {
    return { domain: 'booking', domainTitle: 'Booking App' };
  }
  if (/(dashboard|analytics|admin|metrics|kpi|report)/.test(lower)) {
    return { domain: 'dashboard', domainTitle: 'Analytics Dashboard' };
  }
  if (/(docs|documentation|blog|cms|article|markdown|newsletter)/.test(lower)) {
    return { domain: 'docs', domainTitle: 'Docs & Editorial' };
  }
  if (/(cli|command line|binary|scanner|scaffold)/.test(lower)) {
    return { domain: 'cli', domainTitle: 'CLI Developer Tool' };
  }
  if (/(chat|message|realtime|websocket|social|forum)/.test(lower)) {
    return { domain: 'chat', domainTitle: 'Realtime Messaging' };
  }
  if (/(portfolio|personal site|resume|cv|landing)/.test(lower)) {
    return { domain: 'portfolio', domainTitle: 'Personal Portfolio' };
  }
  if (/(^|\b)(ai|chatbot|copilot|assistant|llm|rag|agent|mcp|vector)(\b|$)/.test(lower)) {
    return { domain: 'ai', domainTitle: 'AI Workspace & Agents' };
  }
  if (/(kanban|sprint|issue tracker|project tracker|software|workflow app|ide|crm)/.test(lower)) {
    return { domain: 'software', domainTitle: 'Software Workspace' };
  }
  if (/(rest api|api|gateway|backend|microservice|endpoint|graphql)/.test(lower)) {
    return { domain: 'api', domainTitle: 'REST API Service' };
  }

  const tokens = lower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
    .slice(0, 2);
  const domain = tokens.join('_') || 'workspace';
  const domainTitle = tokens.map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(' ') || 'Forge Workspace';
  return { domain, domainTitle };
}

export function parsePromptIntent(prompt: string, presetId?: string): ParsedPromptIntent {
  const lower = prompt.trim().toLowerCase();
  const { domain, domainTitle } = detectDomain(lower, presetId);

  const features: string[] = [];
  if (/(motion|animate|scroll|hero|reveal)/.test(lower) || presetId === 'motion') features.push('motion');
  if (/(bento|grid|showcase|catalog|product|gallery)/.test(lower)) features.push('showcase-grid');
  if (/(pricing|billing|subscription|plan|stripe|checkout|saas)/.test(lower)) features.push('monetization');
  if (/(table|dashboard|analytics|metrics|kpi|admin|csv)/.test(lower)) features.push('tabular-analytics');
  if (/(form|booking|contact|submit|appointment|schedule|checkout)/.test(lower)) features.push('validated-forms');
  if (/(auth|login|signup|account|rbac|admin|saas|booking|security|private)/.test(lower)) features.push('auth');
  if (/(terminal|cli|security|cve|rust|proxy|advisory)/.test(lower) || presetId === 'security') features.push('security-terminal');
  if (/(seo|json-ld|sitemap|audit|case study|docs|blog|cms)/.test(lower) || presetId === 'seo') features.push('structured-content');
  if (/(stream|sse|ndjson|realtime|live|chat|ticker)/.test(lower)) features.push('streaming');
  if (/(webhook|stripe|payment|event|notify|relay|booking|ecommerce|saas)/.test(lower)) features.push('webhooks');
  if (/(ai|chatbot|copilot|assistant|llm|rag|agent|vector|mcp)/.test(lower)) features.push('ai-workspace');
  if (/(kanban|sprint|task|issue|command palette|shortcut|software)/.test(lower)) features.push('productivity-ui');
  if (/(chart|graph|sparkline|metrics|analytics|revenue)/.test(lower)) features.push('charts');
  if (features.length === 0) features.push('crud', 'monochrome-ui');

  const needsAuth = features.includes('auth') || domain === 'saas' || domain === 'booking' || domain === 'dashboard';
  const needsDb = !/(static only|no db|no database)/.test(lower);
  const needsStreaming = features.includes('streaming') || domain === 'chat' || domain === 'ai';

  const pageEstimate = Math.min(
    8,
    Math.max(
      2,
      2 +
        (features.includes('showcase-grid') ? 1 : 0) +
        (features.includes('monetization') ? 1 : 0) +
        (features.includes('tabular-analytics') ? 1 : 0) +
        (features.includes('structured-content') ? 1 : 0) +
        (needsAuth ? 1 : 0)
    )
  );

  const complexity: ParsedPromptIntent['complexity'] =
    features.length >= 4 || (needsAuth && needsDb && features.includes('webhooks'))
      ? 'high'
      : features.length >= 2 || pageEstimate >= 4
      ? 'medium'
      : 'low';

  return {
    domain,
    domainTitle,
    features,
    pageCount: pageEstimate,
    needsAuth,
    needsDb,
    needsStreaming,
    complexity,
  };
}

function scoreComponent(
  comp: RegistryComponent,
  lower: string,
  intent: ParsedPromptIntent,
  presetId?: string
): { score: number; reason: string } {
  let score = comp.baseScore;
  const reasons: string[] = [];

  if (presetId && comp.presets.includes(presetId)) {
    score += 45;
    reasons.push(`matches "${presetId}" preset`);
  }

  const matchedKeywords = comp.keywords.filter((kw) => lower.includes(kw));
  if (matchedKeywords.length > 0) {
    score += matchedKeywords.length * 14;
    reasons.push(`keyword hit: ${matchedKeywords.slice(0, 3).join(', ')}`);
  }

  if (comp.id === 'auth-gate' && intent.needsAuth) {
    score += 32;
    reasons.push('prompt requires auth/session control');
  }
  if (comp.id === 'sqlite-store' && intent.needsDb) {
    score += 24;
    reasons.push('persistent SQL storage needed');
  }
  if (comp.id === 'sse-stream' && intent.needsStreaming) {
    score += 36;
    reasons.push('real-time/streaming updates requested');
  }
  if (comp.id === 'pricing-table' && (intent.domain === 'saas' || intent.features.includes('monetization'))) {
    score += 34;
    reasons.push('tier/pricing flow fits domain');
  }
  if (comp.id === 'data-table' && (intent.domain === 'dashboard' || intent.domain === 'booking' || intent.domain === 'saas')) {
    score += 30;
    reasons.push('tabular records view fits domain');
  }
  if (comp.id === 'form-validated' && (intent.domain === 'booking' || intent.domain === 'ecommerce' || intent.domain === 'portfolio')) {
    score += 26;
    reasons.push('validated user input required');
  }
  if (comp.id === 'webhook-relay' && (intent.domain === 'ecommerce' || intent.domain === 'saas' || intent.domain === 'booking')) {
    score += 24;
    reasons.push('event callbacks strengthen reliability');
  }
  if (comp.id === 'bento-grid' && (intent.domain === 'ecommerce' || intent.domain === 'portfolio' || intent.domain === 'motion')) {
    score += 24;
    reasons.push('visual showcase grid fits domain');
  }
  if (comp.id === 'case-study-grid' && (intent.domain === 'seo' || intent.domain === 'docs')) {
    score += 30;
    reasons.push('structured editorial/SEO layout needed');
  }
  if (comp.id === 'terminal-bio' && intent.domain === 'security') {
    score += 32;
    reasons.push('security advisory & terminal aesthetic');
  }
  if (comp.id === 'json-error-guard') {
    score += 18;
    reasons.push('enforces JSON-only 400/404/429/500 envelopes');
  }
  if (comp.id === 'ai-chat-workspace' && (intent.domain === 'ai' || intent.features.includes('ai-workspace'))) {
    score += 42;
    reasons.push('streaming AI chat interface fits prompt');
  }
  if (comp.id === 'rag-vector-index' && (intent.domain === 'ai' || lower.includes('rag') || lower.includes('knowledge') || lower.includes('search'))) {
    score += 36;
    reasons.push('local cosine-similarity retrieval fits prompt');
  }
  if (comp.id === 'agent-tool-runner' && (intent.domain === 'ai' || lower.includes('agent') || lower.includes('tool') || lower.includes('workflow'))) {
    score += 34;
    reasons.push('validated tool runner powers AI/automation flows');
  }
  if (comp.id === 'kanban-workflow' && (intent.domain === 'software' || intent.features.includes('productivity-ui'))) {
    score += 38;
    reasons.push('multi-column workflow board fits software app');
  }
  if (comp.id === 'command-palette' && (intent.domain === 'software' || intent.domain === 'saas' || intent.domain === 'dashboard' || intent.domain === 'ai')) {
    score += 24;
    reasons.push('Cmd+K launcher elevates software UX');
  }
  if (comp.id === 'analytics-chart-kit' && (intent.domain === 'dashboard' || intent.features.includes('charts'))) {
    score += 30;
    reasons.push('responsive SVG charts fit analytics view');
  }
  if (comp.id === 'rate-limiter' && (intent.domain === 'api' || intent.domain === 'security' || intent.domain === 'ai')) {
    score += 22;
    reasons.push('protects endpoints with 429 sliding window');
  }
  if (comp.id === 'design-system-tokens' && (intent.domain === 'portfolio' || intent.domain === 'motion' || intent.domain === 'seo' || lower.includes('premium') || lower.includes('website'))) {
    score += 26;
    reasons.push('semantic tokens & motion scale ensure visual polish');
  }

  return {
    score,
    reason: reasons.length > 0 ? reasons.join(' · ') : `baseline ${comp.category.toUpperCase()} block`,
  };
}

export function runDecisionBrain(prompt: string, engine: string, presetId?: string): EnginePlanOutput {
  const cleanPrompt = prompt.trim();
  const lower = cleanPrompt.toLowerCase();
  const engineLabel = engine === 'rule-planner' ? 'Rule Planner + Templates' : 'Forge Engine v1 (Native · Offline)';
  const intent = parsePromptIntent(cleanPrompt, presetId);

  // Step 1: Check learned recipes & basic synonyms FIRST before falling back to the 28-blueprint corpus
  const synonymExpansion = expandSynonyms(cleanPrompt);
  const learnedMatch = matchLearnedRecipe(cleanPrompt);

  if (learnedMatch && !presetId) {
    intent.domain = learnedMatch.recipe.domain;
    intent.domainTitle = learnedMatch.recipe.domain.charAt(0).toUpperCase() + learnedMatch.recipe.domain.slice(1);
  } else if (synonymExpansion.matchedDomain && !presetId && intent.domain !== synonymExpansion.matchedDomain && !['motion', 'security', 'seo'].includes(intent.domain)) {
    intent.domain = synonymExpansion.matchedDomain;
    intent.domainTitle =
      synonymExpansion.matchedDomain === 'ecommerce'
        ? 'E-Commerce Storefront'
        : synonymExpansion.matchedDomain === 'saas'
        ? 'SaaS Application'
        : synonymExpansion.matchedDomain === 'booking'
        ? 'Booking App'
        : synonymExpansion.matchedDomain === 'dashboard'
        ? 'Analytics Dashboard'
        : synonymExpansion.matchedDomain === 'docs'
        ? 'Docs & Editorial'
        : synonymExpansion.matchedDomain === 'cli'
        ? 'CLI Developer Tool'
        : synonymExpansion.matchedDomain === 'api'
        ? 'REST API Service'
        : synonymExpansion.matchedDomain === 'ai'
        ? 'AI Workspace & Agents'
        : synonymExpansion.matchedDomain === 'software'
        ? 'Software Workspace'
        : intent.domainTitle;
  }
  if (synonymExpansion.boostedComponents.includes('auth-gate')) {
    intent.needsAuth = true;
  }

  // Step 2: Score against the 28-blueprint offline training corpus + Stack v2 Curated Index (fallback / enrichment)
  const corpusHits = matchTrainingCorpus(cleanPrompt, intent.domain);
  const topCorpus = corpusHits[0]?.blueprint;
  const preferredLangs = topCorpus?.recommendedLangs || ['ts', 'sql'];
  const stackV2Hits = queryStackV2Index(cleanPrompt, preferredLangs, 4);

  const corpusMatches: CorpusMatchSummary[] = corpusHits.map((m) => ({
    id: m.blueprint.id,
    title: m.blueprint.title,
    domain: m.blueprint.domain,
    score: m.score,
    matchedKeywords: m.matchedKeywords,
  }));
  const stackV2Refs: StackV2RefSummary[] = stackV2Hits.map((h) => ({
    id: h.pattern.id,
    source: h.pattern.source,
    lang: h.pattern.lang,
    license: h.pattern.license,
    tags: h.pattern.tags,
    snippet: h.pattern.snippet,
  }));

  const scored = COMPONENT_REGISTRY.map((comp) => {
    const { score: baseScore, reason } = scoreComponent(comp, lower, intent, presetId);
    let score = baseScore;
    const extraReasons: string[] = [];

    if (learnedMatch?.recipe.components.includes(comp.id)) {
      score += 60;
      extraReasons.push(`learned recipe "${learnedMatch.recipe.id}" (+60)`);
    }
    if (synonymExpansion.boostedComponents.includes(comp.id)) {
      score += 28;
      extraReasons.push(`synonym boost (+28)`);
    }
    const corpusBoost = topCorpus?.componentWeights[comp.id] || 0;
    if (corpusBoost > 0) {
      score += corpusBoost;
      extraReasons.push(`corpus "${topCorpus?.title}" (+${corpusBoost})`);
    }
    const fullReason = extraReasons.length > 0 ? `${reason} · ${extraReasons.join(' · ')}` : reason;
    return {
      comp,
      decision: {
        id: comp.id,
        name: comp.name,
        category: comp.category,
        score,
        reason: fullReason,
        routes: comp.routes,
        sqlTables: comp.sqlTables,
        dependencies: comp.dependencies,
      } as ScoredComponentDecision,
    };
  }).sort((a, b) => b.decision.score - a.decision.score);

  // Pick winning set: ensure at least 2 UI + 1 API + (sqlite-store if needsDb), max 6 blocks total
  const chosenIds = new Set<string>();
  const addById = (id: string) => {
    if (chosenIds.size < 6) chosenIds.add(id);
  };

  // Always guarantee json-error-guard
  addById('json-error-guard');

  // Ensure top 2 UI blocks
  for (const item of scored) {
    if (item.comp.category === 'ui' && chosenIds.size < 3) {
      addById(item.comp.id);
    }
  }
  // Ensure DB block if needed
  if (intent.needsDb) {
    addById('sqlite-store');
  }
  // Fill remaining slots with highest-scoring unselected blocks
  for (const item of scored) {
    if (!chosenIds.has(item.comp.id) && chosenIds.size < 6) {
      addById(item.comp.id);
    }
  }

  const chosen = scored.filter((s) => chosenIds.has(s.comp.id)).map((s) => s.decision);
  const alternatives = scored.filter((s) => !chosenIds.has(s.comp.id)).slice(0, 3).map((s) => s.decision);

  const fileSeen = new Set<string>();
  const filePlan: Array<{ path: string; delta: string; tone: 'add' | 'mod' }> = [];
  for (const item of chosen) {
    const comp = COMPONENT_REGISTRY.find((c) => c.id === item.id);
    if (!comp) continue;
    for (const f of comp.files) {
      if (!fileSeen.has(f.path)) {
        fileSeen.add(f.path);
        filePlan.push({ path: f.path, delta: f.delta, tone: f.tone });
      }
    }
  }
  // Always ensure web/index.html is included as the rendered entry
  if (!fileSeen.has('web/index.html')) {
    filePlan.unshift({ path: 'web/index.html', delta: '+68', tone: 'add' });
  }

  const routeSet = new Set<string>();
  const tableSet = new Set<string>();
  const depSet = new Set<string>();
  for (const item of chosen) {
    for (const r of item.routes) routeSet.add(r);
    for (const t of item.sqlTables) tableSet.add(t);
    for (const d of item.dependencies) depSet.add(d);
  }
  if (learnedMatch) {
    for (const r of learnedMatch.recipe.routes) routeSet.add(r);
    for (const fp of learnedMatch.recipe.files) {
      if (!fileSeen.has(fp)) {
        fileSeen.add(fp);
        filePlan.push({ path: fp, delta: '+52', tone: 'add' });
      }
    }
  }
  if (topCorpus) {
    for (const r of topCorpus.routes) routeSet.add(r);
    for (const t of topCorpus.sqlSchemas) tableSet.add(t);
  }
  for (const ref of stackV2Hits.slice(0, 2)) {
    for (const h of ref.pattern.schemaHints) tableSet.add(h);
  }

  const routeScope = Array.from(routeSet).join(', ');
  const dbSchema = Array.from(tableSet);
  const dependencies = Array.from(depSet);
  const totalScore = chosen.reduce((sum, c) => sum + c.score, 0);

  const learnLine = learnedMatch
    ? `Learned recipe hit "${learnedMatch.recipe.id}" (terms: ${learnedMatch.matchedTerms.join(', ')})`
    : synonymExpansion.hits.length > 0
    ? `Synonyms: ${synonymExpansion.hits.join(', ')}`
    : `No saved recipe hit — using 28-blueprint corpus`;

  const thinkingSteps = [
    `1. ${learnLine} → domain="${intent.domain}", complexity="${intent.complexity}", auth=${intent.needsAuth}.`,
    `2. Corpus match (${TRAINING_CORPUS.length} blueprints) → "${topCorpus?.title || 'baseline'}" + ${stackV2Refs.length} Stack v2 Curated patterns.`,
    `3. Scored ${COMPONENT_REGISTRY.length} registry blocks; selected ${chosen.length}: ${chosen.map((c) => `${c.id}(${c.score})`).join(', ')}.`,
    `4. Composed ${filePlan.length} files, ${dbSchema.length} SQL tables, and ${routeSet.size} active routes.`,
  ];

  const tasks: EnginePlanOutput['tasks'] = [
    { id: 't1', label: `Compose ${chosen[0]?.name || 'entry'} & layout`, status: 'Verified' },
    { id: 't2', label: `Wire ${chosen[1]?.id || 'crud-rest'} routes`, status: 'Building' },
    { id: 't3', label: `Provision ${dbSchema.length} SQL table(s)`, status: 'Todo' },
    { id: 't4', label: 'Verify JSON-only 400/404/429/500 QA', status: 'Todo' },
  ];

  return {
    engine: engineLabel,
    domain: intent.domain,
    decision: {
      intent,
      chosen,
      alternatives,
      dependencies,
      totalScore,
      corpusMatches,
      stackV2Refs,
      learnedRecipeMatch: learnedMatch
        ? {
            id: learnedMatch.recipe.id,
            prompt: learnedMatch.recipe.prompt,
            domain: learnedMatch.recipe.domain,
            score: learnedMatch.score,
            matchedTerms: learnedMatch.matchedTerms,
          }
        : null,
      synonymHits: synonymExpansion.hits,
    },
    thinking: {
      durationSec: `${(0.7 + chosen.length * 0.1).toFixed(1)}s`,
      steps: thinkingSteps,
    },
    summary: learnedMatch
      ? `Reused learned recipe "${learnedMatch.recipe.id}" for "${intent.domainTitle}" → ${chosen.length} components, ${filePlan.length} files & ${dbSchema.length} SQL tables.`
      : `Matched "${topCorpus?.title || intent.domainTitle}" + ${stackV2Refs.length} Stack v2 patterns → selected ${chosen.length} components (${chosen.map((c) => c.id).join(', ')}), ${filePlan.length} files & ${dbSchema.length} SQL tables.`,
    blueprint: {
      architecture: `${intent.domainTitle} composed from ${chosen.map((c) => c.id).join(' + ')} (source: ${learnedMatch ? 'learned recipe' : topCorpus?.title || 'general'}, ${intent.complexity} complexity).`,
      designSystem: 'Forge Stitch tokens (#151314 surface / #211F20 container / #FFB2B7 primary / #FFC640 secondary / #64DCA0 tertiary), Schibsted Grotesk, Lato & Spline Sans Mono.',
      filePlan,
      dbSchema: dbSchema.length > 0 ? dbSchema : ['builds (id, status, latency_ms)'],
      routeScope,
    },
    tasks,
  };
}

export function renderComposedEntryHtml(params: {
  buildId: string;
  prompt: string;
  decision: PlanDecision;
}): string {
  const { buildId, prompt, decision } = params;
  return renderRichPreviewApp({
    buildId,
    prompt,
    domain: decision.intent.domain,
    domainTitle: decision.intent.domainTitle,
    routes: Array.from(new Set(decision.chosen.flatMap((c) => c.routes))),
    chosenIds: decision.chosen.map((c) => c.id),
    corpusTitle: decision.corpusMatches?.[0]?.title,
  });
}
