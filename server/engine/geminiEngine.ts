// ---------------------------------------------------------------------------
// Forge Server-Side AI Engine (@google/genai Interactions API)
// API key is read strictly from process.env.GEMINI_API_KEY on the server.
// Never silently falls back to fake/mock output when the API is unavailable.
// Strict erasable TypeScript syntax for Node 22 native TS & tsx compatibility.
// ---------------------------------------------------------------------------
import { GoogleGenAI } from '@google/genai';
import { isSafeFilePath, isSafeHexColor, isSafeRoute, sanitizeMockupHtml } from './security.ts';
import type { StoredDesignSpec } from './store.ts';

export const AI_MODEL_DEFAULT = 'gemini-helium';

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

export function isAiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 8 && key !== 'MY_GEMINI_API_KEY');
}

function getAiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!isAiConfigured()) {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Open Settings > Secrets to attach a key before using live AI generation.'
    ) as Error & { status?: number; code?: string };
    err.status = 503;
    err.code = 'AI_KEY_MISSING';
    throw err;
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

export function mapAiError(err: unknown): { status: number; code: string; message: string } {
  const e = err as { status?: number; statusCode?: number; code?: string; message?: string };
  const rawMsg = typeof e?.message === 'string' ? e.message : 'AI generation failed.';
  const status = typeof e?.status === 'number' ? e.status : typeof e?.statusCode === 'number' ? e.statusCode : 500;

  if (e?.code === 'AI_KEY_MISSING') {
    return { status: 503, code: 'AI_KEY_MISSING', message: rawMsg };
  }
  if (status === 401 || status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMsg)) {
    return {
      status: 403,
      code: 'AI_AUTH_ERROR',
      message: 'API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMsg)) {
    return {
      status: 429,
      code: 'AI_QUOTA_EXCEEDED',
      message: 'AI quota reached. Wait a moment and retry, or select a billing-enabled key in Settings > Secrets.',
    };
  }
  if (status === 404 || /NOT_FOUND/i.test(rawMsg)) {
    return {
      status: 404,
      code: 'AI_MODEL_NOT_FOUND',
      message: `Model "${AI_MODEL_DEFAULT}" returned 404. Verify model availability.`,
    };
  }
  return { status: status >= 400 && status < 600 ? status : 500, code: 'AI_ERROR', message: rawMsg.slice(0, 400) };
}

export async function generateAiDesignSpec(params: {
  prompt: string;
  stylePreset?: string;
}): Promise<StoredDesignSpec> {
  const ai = getAiClient();
  const preset = params.stylePreset || 'Precision Dark';

  const interaction = await ai.interactions.create({
    model: AI_MODEL_DEFAULT,
    system_instruction:
      'You are an elite product designer and systems architect. Return ONLY valid JSON matching the requested schema. ' +
      'For each screen HTML mockup, produce a complete, self-contained HTML5 document (<!doctype html>...) using embedded <style> CSS, ' +
      'matching the palette/typography tokens you chose, crisp visual hierarchy, realistic domain copy, zero external CDN URLs or external script src tags, and responsive layout. ' +
      'Design 2 distinct key screens (one desktop overview/home screen, one mobile core interaction screen).',
    input: `Create a visual Design System, System Architecture diagram, and 2 responsive UI mockup screens for:\n"${params.prompt}"\nPreferred aesthetic preset: ${preset}.`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          mood: { type: 'string' },
          palette: {
            type: 'object',
            properties: {
              surface: { type: 'string' },
              container: { type: 'string' },
              primary: { type: 'string' },
              secondary: { type: 'string' },
              accent: { type: 'string' },
              text: { type: 'string' },
              muted: { type: 'string' },
            },
            required: ['surface', 'container', 'primary', 'secondary', 'accent', 'text', 'muted'],
          },
          typography: {
            type: 'object',
            properties: {
              displayFont: { type: 'string' },
              bodyFont: { type: 'string' },
              monoFont: { type: 'string' },
            },
            required: ['displayFont', 'bodyFont', 'monoFont'],
          },
          spacing: {
            type: 'object',
            properties: {
              radius: { type: 'string' },
              density: { type: 'string', enum: ['compact', 'balanced', 'airy'] },
            },
            required: ['radius', 'density'],
          },
          architectureNodes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                label: { type: 'string' },
                layer: { type: 'string', enum: ['ui', 'api', 'data', 'external'] },
                detail: { type: 'string' },
              },
              required: ['id', 'label', 'layer', 'detail'],
            },
          },
          architectureEdges: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                from: { type: 'string' },
                to: { type: 'string' },
                label: { type: 'string' },
              },
              required: ['from', 'to', 'label'],
            },
          },
          screens: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                title: { type: 'string' },
                viewport: { type: 'string', enum: ['desktop', 'mobile'] },
                summary: { type: 'string' },
                html: { type: 'string' },
              },
              required: ['id', 'title', 'viewport', 'summary', 'html'],
            },
          },
        },
        required: [
          'title',
          'mood',
          'palette',
          'typography',
          'spacing',
          'architectureNodes',
          'architectureEdges',
          'screens',
        ],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) throw new Error('AI returned an empty design response.');
  const parsed = JSON.parse(text) as Partial<StoredDesignSpec>;
  const now = new Date().toISOString();

  const spec: StoredDesignSpec = {
    id: `dsn_${Date.now().toString(36)}`,
    prompt: params.prompt,
    title: String(parsed.title || 'Design System').slice(0, 80),
    mood: String(parsed.mood || preset).slice(0, 60),
    palette: {
      surface: isSafeHexColor(parsed.palette?.surface, '#151314'),
      container: isSafeHexColor(parsed.palette?.container, '#211F20'),
      primary: isSafeHexColor(parsed.palette?.primary, '#FFB2B7'),
      secondary: isSafeHexColor(parsed.palette?.secondary, '#FFC640'),
      accent: isSafeHexColor(parsed.palette?.accent, '#64DCA0'),
      text: isSafeHexColor(parsed.palette?.text, '#EDE5E5'),
      muted: isSafeHexColor(parsed.palette?.muted, '#B8A6A6'),
    },
    typography: {
      displayFont: String(parsed.typography?.displayFont || 'Schibsted Grotesk').slice(0, 48),
      bodyFont: String(parsed.typography?.bodyFont || 'Lato').slice(0, 48),
      monoFont: String(parsed.typography?.monoFont || 'Spline Sans Mono').slice(0, 48),
    },
    spacing: {
      radius: ['0px', '4px', '6px', '8px', '12px', '16px'].includes(String(parsed.spacing?.radius || ''))
        ? String(parsed.spacing?.radius)
        : '8px',
      density:
        parsed.spacing?.density === 'compact' || parsed.spacing?.density === 'airy'
          ? parsed.spacing.density
          : 'balanced',
    },
    architectureNodes: (Array.isArray(parsed.architectureNodes) ? parsed.architectureNodes : [])
      .slice(0, 12)
      .map((n, i) => ({
        id: /^[a-zA-Z0-9_-]{1,32}$/.test(String(n.id || '')) ? String(n.id) : `node_${i + 1}`,
        label: String(n.label || 'Module').slice(0, 48),
        layer: n.layer === 'api' || n.layer === 'data' || n.layer === 'external' ? n.layer : 'ui',
        detail: String(n.detail || '').slice(0, 180),
      })),
    architectureEdges: (Array.isArray(parsed.architectureEdges) ? parsed.architectureEdges : [])
      .slice(0, 16)
      .map((e) => ({
        from: String(e.from || '').slice(0, 32),
        to: String(e.to || '').slice(0, 32),
        label: String(e.label || '').slice(0, 32),
      })),
    screens: (Array.isArray(parsed.screens) ? parsed.screens : []).slice(0, 4).map((s, i) => ({
      id: /^[a-zA-Z0-9_-]{1,32}$/.test(String(s.id || '')) ? String(s.id) : `scr_${i + 1}`,
      title: String(s.title || `Screen ${i + 1}`).slice(0, 48),
      viewport: s.viewport === 'mobile' ? 'mobile' : 'desktop',
      summary: String(s.summary || '').slice(0, 180),
      html: sanitizeMockupHtml(String(s.html || '')),
    })),
    source: 'ai',
    createdAt: now,
    updatedAt: now,
  };

  return spec;
}

export async function generateAiPlan(params: {
  prompt: string;
  designSpec?: StoredDesignSpec | null;
}) {
  const ai = getAiClient();
  const designContext = params.designSpec
    ? `\nApproved Design System:\nTitle: ${params.designSpec.title}\nMood: ${params.designSpec.mood}\nPalette: ${JSON.stringify(params.designSpec.palette)}\nTypography: ${JSON.stringify(params.designSpec.typography)}\nScreens: ${params.designSpec.screens.map((s) => s.title).join(', ')}`
    : '';

  const interaction = await ai.interactions.create({
    model: AI_MODEL_DEFAULT,
    system_instruction:
      'You are a senior software architect creating a focused, realistic multi-file engineering plan for a React + TypeScript + CSS app. Return strictly valid JSON matching the schema.',
    input: `Create a tailored architecture and multi-file plan for:\n"${params.prompt}"${designContext}`,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          domain: { type: 'string' },
          domainTitle: { type: 'string' },
          summary: { type: 'string' },
          architecture: { type: 'string' },
          designSystem: { type: 'string' },
          filePlan: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                path: { type: 'string' },
                delta: { type: 'string' },
                tone: { type: 'string', enum: ['add', 'mod'] },
              },
              required: ['path', 'delta', 'tone'],
            },
          },
          dbSchema: { type: 'array', items: { type: 'string' } },
          routes: { type: 'array', items: { type: 'string' } },
          thinkingSteps: { type: 'array', items: { type: 'string' } },
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                status: { type: 'string', enum: ['Verified', 'Building', 'Todo', 'Blocked'] },
              },
              required: ['label', 'status'],
            },
          },
        },
        required: [
          'domain',
          'domainTitle',
          'summary',
          'architecture',
          'designSystem',
          'filePlan',
          'dbSchema',
          'routes',
          'thinkingSteps',
          'tasks',
        ],
      },
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) throw new Error('AI returned an empty plan response.');
  const raw = JSON.parse(text) as {
    domain: string;
    domainTitle: string;
    summary: string;
    architecture: string;
    designSystem: string;
    filePlan: Array<{ path: string; delta: string; tone: 'add' | 'mod' }>;
    dbSchema: string[];
    routes: string[];
    thinkingSteps: string[];
    tasks: Array<{ label: string; status: 'Verified' | 'Building' | 'Todo' | 'Blocked' }>;
  };

  const filePlan = (raw.filePlan || [])
    .filter((f) => isSafeFilePath(f.path))
    .slice(0, 14)
    .map((f) => ({ path: f.path, delta: f.delta || '+48', tone: f.tone === 'mod' ? 'mod' as const : 'add' as const }));
  const routes = (raw.routes || []).filter((r) => isSafeRoute(r)).slice(0, 16);

  return {
    engine: `${AI_MODEL_DEFAULT} (Server AI)`,
    domain: String(raw.domain || 'custom').slice(0, 40),
    domainTitle: String(raw.domainTitle || 'Custom Application').slice(0, 60),
    thinking: {
      durationSec: 'AI',
      steps: (raw.thinkingSteps || []).slice(0, 6).map((s, i) => `${i + 1}. ${s}`),
    },
    summary: String(raw.summary || '').slice(0, 400),
    blueprint: {
      architecture: String(raw.architecture || '').slice(0, 400),
      designSystem: String(raw.designSystem || '').slice(0, 400),
      filePlan: filePlan.length > 0 ? filePlan : [{ path: 'src/App.tsx', delta: '+120', tone: 'add' as const }],
      dbSchema: (raw.dbSchema || []).slice(0, 10),
      routeScope: routes.length > 0 ? routes.join(', ') : '/',
    },
    tasks: (raw.tasks || []).slice(0, 8).map((t, i) => ({
      id: `t${i + 1}`,
      label: String(t.label || 'Implement module').slice(0, 100),
      status: t.status || 'Todo',
    })),
  };
}

export interface StreamBuildEvent {
  type: 'thinking' | 'file_start' | 'file_chunk' | 'log' | 'done' | 'error';
  step?: number;
  text?: string;
  path?: string;
  code?: string;
  channel?: string;
  line?: string;
  bundleId?: string;
  files?: Array<{ path: string; content: string }>;
  error?: string;
}

export async function streamAiBuildFiles(params: {
  prompt: string;
  designSpec?: StoredDesignSpec | null;
  existingFiles?: Array<{ path: string; content: string }>;
  onEvent: (event: StreamBuildEvent) => void;
}): Promise<Array<{ path: string; content: string }>> {
  const ai = getAiClient();
  const designContext = params.designSpec
    ? `\nMatch this approved Design System exactly:\nPalette: ${JSON.stringify(params.designSpec.palette)}\nTypography: ${JSON.stringify(params.designSpec.typography)}\nRadius: ${params.designSpec.spacing.radius}, Density: ${params.designSpec.spacing.density}\nScreens: ${params.designSpec.screens.map((s) => `${s.title} (${s.summary})`).join('; ')}\n`
    : '';
  const editContext =
    params.existingFiles && params.existingFiles.length > 0
      ? `\nExisting workspace files (update what is needed and keep imports valid):\n${params.existingFiles
          .slice(0, 6)
          .map((f) => `--- ${f.path} ---\n${f.content.slice(0, 1200)}`)
          .join('\n\n')}\n`
      : '';

  params.onEvent({ type: 'thinking', step: 1, text: `Analyzing prompt with ${AI_MODEL_DEFAULT}...` });

  const systemInstruction =
    'You are an expert React + TypeScript + Tailwind/CSS software engineer building a complete, working, genuinely unique application. ' +
    'CRITICAL FORMAT: Output files ONLY using exact delimiters:\n' +
    '<<<FILE: src/App.tsx>>>\n...complete code...\n<<<END_FILE>>>\n' +
    'Rules:\n' +
    '1. Always include `src/App.tsx` exporting `default function App()` and `src/styles.css` with crisp, responsive styling.\n' +
    '2. You may split helpers/components into `src/components/*.tsx` or `src/data/*.ts` and import them using relative paths (e.g. `./components/Player`).\n' +
    '3. Only import from `react`, `react-dom/client`, `lucide-react`, or relative files you emit. Never import Node modules or external URLs.\n' +
    '4. Build real interactive state (working search, filters, forms, playback controls, calculations, tabs, empty states—no stubs or placeholders!).\n' +
    '5. Never use `dangerouslySetInnerHTML`, `innerHTML`, or `eval`.';

  const stream = await ai.interactions.create({
    model: AI_MODEL_DEFAULT,
    system_instruction: systemInstruction,
    input: `Build a complete, interactive, production-quality React app for:\n"${params.prompt}"${designContext}${editContext}`,
    stream: true,
    store: false,
  });

  params.onEvent({ type: 'thinking', step: 2, text: 'Streaming bespoke React modules...' });

  let rawBuffer = '';
  let emittedFiles: Array<{ path: string; content: string }> = [];
  let currentPath: string | null = null;
  let lastSentLen = 0;

  for await (const event of stream) {
    if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
      rawBuffer += event.delta.text;

      // Incrementally detect <<<FILE: path>>> ... <<<END_FILE>>> blocks
      while (true) {
        if (!currentPath) {
          const openMatch = rawBuffer.match(/<<<FILE:\s*([^\r\n>]+?)>>>\s*\n?/);
          if (!openMatch || openMatch.index === undefined) break;
          const candidatePath = openMatch[1].trim();
          rawBuffer = rawBuffer.slice(openMatch.index + openMatch[0].length);
          lastSentLen = 0;
          if (isSafeFilePath(candidatePath)) {
            currentPath = candidatePath;
            params.onEvent({ type: 'file_start', path: currentPath });
          } else {
            currentPath = '__skip__';
          }
        }

        const endIdx = rawBuffer.indexOf('<<<END_FILE>>>');
        if (endIdx >= 0) {
          const fileContent = rawBuffer.slice(0, endIdx).replace(/\r\n/g, '\n');
          rawBuffer = rawBuffer.slice(endIdx + '<<<END_FILE>>>'.length);
          if (currentPath !== '__skip__') {
            if (fileContent.length > lastSentLen) {
              params.onEvent({ type: 'file_chunk', path: currentPath, code: fileContent.slice(lastSentLen) });
            }
            emittedFiles.push({ path: currentPath, content: fileContent.trim() + '\n' });
            params.onEvent({ type: 'log', channel: 'build', line: `Generated ${currentPath} (${fileContent.length} bytes)` });
          }
          currentPath = null;
          lastSentLen = 0;
        } else {
          // Stream partial chunk safely (keep last 20 chars buffered in case delimiter splits)
          const safeEnd = Math.max(lastSentLen, rawBuffer.length - 20);
          if (currentPath !== '__skip__' && safeEnd > lastSentLen) {
            params.onEvent({ type: 'file_chunk', path: currentPath, code: rawBuffer.slice(lastSentLen, safeEnd) });
            lastSentLen = safeEnd;
          }
          break;
        }
      }
    }
  }

  // Flush final file if stream ended cleanly without closing marker
  if (currentPath && currentPath !== '__skip__' && rawBuffer.trim().length > 0) {
    emittedFiles.push({ path: currentPath, content: rawBuffer.trim() + '\n' });
  }

  if (emittedFiles.length === 0) {
    throw new Error('AI stream completed without producing valid file blocks.');
  }

  params.onEvent({ type: 'thinking', step: 3, text: `Generated ${emittedFiles.length} file(s); bundling live React preview...` });
  return emittedFiles;
}
