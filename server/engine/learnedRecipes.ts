// ---------------------------------------------------------------------------
// Forge Engine v1 — Offline "Learn From Build" Recipes & Synonym Matcher
// Strict erasable TypeScript syntax for Node 22 native TS & tsx compatibility.
// ---------------------------------------------------------------------------
import { loadStore, saveRecipesToStore } from './store.ts';

export interface LearnedRecipe {
  id: string;
  prompt: string;
  domain: string;
  components: string[];
  routes: string[];
  files: string[];
  createdAt: string;
}

export interface SynonymRule {
  triggers: string[];
  domain?: string;
  boostComponent?: string;
  label: string;
}

export const SYNONYM_RULES: SynonymRule[] = [
  {
    triggers: ['shoes', 'sneakers', 'apparel', 'clothing', 'merch', 'store', 'cart', 'checkout', 'buy', 'shop', 'catalog', 'product'],
    domain: 'ecommerce',
    boostComponent: 'bento-grid',
    label: 'ecommerce',
  },
  {
    triggers: ['login', 'signin', 'sign in', 'signup', 'sign up', 'session', 'password', 'account', 'sso', 'oauth', 'rbac', 'auth'],
    boostComponent: 'auth-gate',
    label: 'auth-gate',
  },
  {
    triggers: ['pricing', 'billing', 'subscription', 'tiers', 'stripe', 'membership', 'saas'],
    domain: 'saas',
    boostComponent: 'pricing-table',
    label: 'saas',
  },
  {
    triggers: ['schedule', 'appointment', 'reserve', 'reservation', 'calendar', 'slot', 'clinic', 'booking'],
    domain: 'booking',
    boostComponent: 'form-validated',
    label: 'booking',
  },
  {
    triggers: ['metrics', 'chart', 'kpi', 'analytics', 'revenue', 'report', 'dashboard', 'admin'],
    domain: 'dashboard',
    boostComponent: 'data-table',
    label: 'dashboard',
  },
  {
    triggers: ['wiki', 'guide', 'manual', 'tutorial', 'docs', 'documentation', 'markdown', 'reference', 'readme'],
    domain: 'docs',
    boostComponent: 'case-study-grid',
    label: 'docs',
  },
  {
    triggers: ['terminal', 'cli', 'binary', 'scanner', 'linter', 'command line'],
    domain: 'cli',
    boostComponent: 'terminal-bio',
    label: 'cli',
  },
  {
    triggers: ['webhook', 'callback', 'event relay', 'hmac', 'notify'],
    boostComponent: 'webhook-relay',
    label: 'webhook-relay',
  },
  {
    triggers: ['stream', 'live updates', 'sse', 'ndjson', 'realtime', 'ticker'],
    boostComponent: 'sse-stream',
    label: 'sse-stream',
  },
  {
    triggers: ['endpoint', 'gateway', 'rest', 'api', 'backend', 'json'],
    domain: 'api',
    boostComponent: 'json-error-guard',
    label: 'api',
  },
  {
    triggers: ['ai', 'chatbot', 'copilot', 'assistant', 'llm', 'claude', 'gpt', 'prompt app'],
    domain: 'ai',
    boostComponent: 'ai-chat-workspace',
    label: 'ai',
  },
  {
    triggers: ['rag', 'vector', 'embedding', 'semantic search', 'knowledge base'],
    domain: 'ai',
    boostComponent: 'rag-vector-index',
    label: 'rag-vector-index',
  },
  {
    triggers: ['agent', 'tool calling', 'mcp', 'orchestrator', 'automation workflow'],
    domain: 'ai',
    boostComponent: 'agent-tool-runner',
    label: 'agent-tool-runner',
  },
  {
    triggers: ['kanban', 'sprint', 'project tracker', 'issue tracker', 'todo board', 'software'],
    domain: 'software',
    boostComponent: 'kanban-workflow',
    label: 'software',
  },
  {
    triggers: ['chart', 'sparkline', 'graph', 'visualization', 'telemetry chart'],
    boostComponent: 'analytics-chart-kit',
    label: 'analytics-chart-kit',
  },
  {
    triggers: ['command palette', 'cmd+k', 'shortcut launcher', 'quick switcher'],
    boostComponent: 'command-palette',
    label: 'command-palette',
  },
  {
    triggers: ['rate limit', 'throttle', 'token bucket', 'quota'],
    boostComponent: 'rate-limiter',
    label: 'rate-limiter',
  },
  {
    triggers: ['design system', 'tokens', 'theme system', 'typography scale'],
    boostComponent: 'design-system-tokens',
    label: 'design-system-tokens',
  },
];

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'for', 'with', 'to', 'of', 'in', 'on', 'build', 'create', 'make', 'me', 'my', 'app', 'site', 'website', 'web', 'simple', 'new',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

export interface SynonymExpansion {
  matchedDomain?: string;
  boostedComponents: string[];
  hits: string[];
}

export function expandSynonyms(prompt: string): SynonymExpansion {
  const lower = prompt.toLowerCase();
  const boosted = new Set<string>();
  const hits: string[] = [];
  let matchedDomain: string | undefined;

  for (const rule of SYNONYM_RULES) {
    const matched = rule.triggers.filter((t) => lower.includes(t));
    if (matched.length > 0) {
      if (rule.domain && !matchedDomain) {
        matchedDomain = rule.domain;
      }
      if (rule.boostComponent) {
        boosted.add(rule.boostComponent);
      }
      hits.push(`${matched[0]}→${rule.label}`);
    }
  }

  return {
    matchedDomain,
    boostedComponents: Array.from(boosted),
    hits,
  };
}

function getRecipesArray(): LearnedRecipe[] {
  return loadStore().recipes;
}

export function listLearnedRecipes(): LearnedRecipe[] {
  return getRecipesArray();
}

export function addLearnedRecipe(input: {
  prompt: string;
  domain: string;
  components: string[];
  routes: string[];
  files: string[];
}): LearnedRecipe {
  const learnedRecipes = getRecipesArray();
  const normalizedPrompt = input.prompt.trim();
  const existingIdx = learnedRecipes.findIndex(
    (r) => r.prompt.trim().toLowerCase() === normalizedPrompt.toLowerCase()
  );

  const recipe: LearnedRecipe = {
    id: existingIdx >= 0 ? learnedRecipes[existingIdx].id : `rcp_${learnedRecipes.length + 1}_${Date.now().toString(36)}`,
    prompt: normalizedPrompt,
    domain: input.domain.trim() || 'workspace',
    components: Array.from(new Set(input.components.filter(Boolean))),
    routes: Array.from(new Set(input.routes.filter(Boolean))),
    files: Array.from(new Set(input.files.filter(Boolean))),
    createdAt: new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    learnedRecipes[existingIdx] = recipe;
  } else {
    learnedRecipes.unshift(recipe);
  }
  saveRecipesToStore(learnedRecipes);
  return recipe;
}

export interface LearnedRecipeMatch {
  recipe: LearnedRecipe;
  score: number;
  matchedTerms: string[];
}

export function matchLearnedRecipe(prompt: string): LearnedRecipeMatch | null {
  const learnedRecipes = getRecipesArray();
  if (learnedRecipes.length === 0) return null;
  const queryLower = prompt.trim().toLowerCase();
  const queryTokens = new Set(tokenize(prompt));
  const querySyn = expandSynonyms(prompt);

  let best: LearnedRecipeMatch | null = null;

  for (const recipe of learnedRecipes) {
    const recLower = recipe.prompt.toLowerCase();
    const recTokens = tokenize(recipe.prompt);
    const matchedTerms: string[] = [];
    let score = 0;

    if (recLower === queryLower) {
      score += 120;
      matchedTerms.push('exact-prompt');
    } else {
      for (const tok of recTokens) {
        if (queryTokens.has(tok)) {
          score += 22;
          matchedTerms.push(tok);
        }
      }
      if (querySyn.matchedDomain && querySyn.matchedDomain === recipe.domain) {
        score += 35;
        matchedTerms.push(`synonym:${querySyn.matchedDomain}`);
      }
      for (const comp of querySyn.boostedComponents) {
        if (recipe.components.includes(comp)) {
          score += 14;
        }
      }
    }

    if (score >= 35 && (!best || score > best.score)) {
      best = {
        recipe,
        score,
        matchedTerms: Array.from(new Set(matchedTerms)).slice(0, 5),
      };
    }
  }

  return best;
}

export function recipesToJsonl(recipes: LearnedRecipe[] = getRecipesArray()): string {
  return recipes
    .map((r) =>
      JSON.stringify({
        id: r.id,
        prompt: r.prompt,
        domain: r.domain,
        components: r.components,
        routes: r.routes,
        files: r.files,
        createdAt: r.createdAt,
      })
    )
    .join('\n');
}
