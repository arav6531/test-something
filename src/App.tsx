import { useCallback, useEffect, useState } from 'react';
import { ChatEntryView } from './components/ChatEntryView';
import { DatasetsConnectorsModal } from './components/DatasetsConnectorsModal';
import { PlaygroundView } from './components/PlaygroundView';
import { WorkspaceView } from './components/WorkspaceView';
import {
  INITIAL_BLUEPRINT,
  INITIAL_DIFF_PATCH,
  INITIAL_ENTRY_MESSAGES,
  INITIAL_FILES,
  INITIAL_PLAN_TASKS,
  INITIAL_QA_CHECKS,
  INITIAL_WORKSPACE_MESSAGES,
  PORTFOLIO_PRESETS,
} from './data/presets';
import { fetchJsonSafe } from './lib/fetchJsonSafe';
import { streamAiBuild, streamBuild } from './lib/streamBuild';
import type {
  AiStatus,
  Blueprint,
  BuildResultManifest,
  BuildStreamState,
  ChatMessage,
  ConnectorRecord,
  ConsoleEntry,
  CooldownState,
  DatasetColumn,
  DatasetRecord,
  DesignSpec,
  DiffPatch,
  EngineId,
  LearnedRecipe,
  NetworkEntry,
  PersistedBuildSummary,
  PlanDecision,
  PlanTask,
  PresetId,
  PromptMode,
  QaCheckItem,
  RoutePath,
  ServerLogLine,
  TerminalEntry,
  WorkspaceFile,
} from './types/forge';

function resolveRouteFromPath(): RoutePath {
  const path = window.location.pathname;
  if (path.startsWith('/workspace')) return '/workspace';
  if (path.startsWith('/playground')) return '/playground';
  return '/';
}

function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function App() {
  const [route, setRoute] = useState<RoutePath>(() => resolveRouteFromPath());
  const [engine, setEngine] = useState<EngineId>('forge-v1');
  const [activePreset, setActivePreset] = useState<PresetId | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [entryMessages, setEntryMessages] = useState<ChatMessage[]>(INITIAL_ENTRY_MESSAGES);
  const [wsMessages, setWsMessages] = useState<ChatMessage[]>(INITIAL_WORKSPACE_MESSAGES);
  const [blueprint, setBlueprint] = useState<Blueprint>(INITIAL_BLUEPRINT);
  const [planDecision, setPlanDecision] = useState<PlanDecision | null>(null);
  const [buildResult, setBuildResult] = useState<BuildResultManifest | null>(null);
  const [planTasks, setPlanTasks] = useState<PlanTask[]>(INITIAL_PLAN_TASKS);
  const [isPlanning, setIsPlanning] = useState(false);
  const [isBuilding, setIsBuilding] = useState(false);
  const [isDesigning, setIsDesigning] = useState(false);
  const [isBundling, setIsBundling] = useState(false);
  const [bundleError, setBundleError] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [activeDesign, setActiveDesign] = useState<DesignSpec | null>(null);
  const [persistedBuilds, setPersistedBuilds] = useState<PersistedBuildSummary[]>([]);
  const [promptMode, setPromptMode] = useState<PromptMode>('build');
  const [lastBuildId, setLastBuildId] = useState<string | null>(null);
  const [lastPromptText, setLastPromptText] = useState('');
  const [learnedRecipes, setLearnedRecipes] = useState<LearnedRecipe[]>(() => {
    try {
      const raw = window.localStorage.getItem('forge_learned_recipes_v1');
      return raw ? (JSON.parse(raw) as LearnedRecipe[]) : [];
    } catch {
      return [];
    }
  });
  const [previewHtmlOverride, setPreviewHtmlOverride] = useState<string | null>(null);
  const [previewRefreshKey, setPreviewRefreshKey] = useState(0);
  const [streamState, setStreamState] = useState<BuildStreamState>({
    active: false,
    phase: 'idle',
    steps: [],
    activeFile: null,
    completedFiles: [],
    bundleId: null,
    chunksReceived: 0,
  });

  const [files, setFiles] = useState<WorkspaceFile[]>(INITIAL_FILES);
  const [selectedFile, setSelectedFile] = useState('server/routes/plan.ts');
  const [diffPatch, setDiffPatch] = useState<DiffPatch>(INITIAL_DIFF_PATCH);

  const [datasets, setDatasets] = useState<DatasetRecord[]>([]);
  const [connectors, setConnectors] = useState<ConnectorRecord[]>([]);
  const [qaChecks, setQaChecks] = useState<QaCheckItem[]>(INITIAL_QA_CHECKS);

  const [cooldown, setCooldown] = useState<CooldownState>({
    active: false,
    retryAfterSec: 0,
    attempt: 1,
    payload: '{"status":429,"code":"RATE_LIMIT","jsonOnly":true}',
  });

  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([
    {
      id: 'c1',
      source: 'fetchJsonSafe',
      tone: 'tertiary',
      message: 'Verified application/json on POST /api/plan (200 OK · 118ms)',
      timestamp: '22:04:12',
    },
    {
      id: 'c2',
      source: 'backoff',
      tone: 'secondary',
      message: '429 received on /api/build — exponential backoff guard ready (2^n * 1000ms)',
      timestamp: '22:04:08',
    },
    {
      id: 'c3',
      source: 'connectors',
      tone: 'tertiary',
      message: 'Masked 4 server-side secrets before client hydration',
      timestamp: '22:04:01',
    },
  ]);

  const [networkLogs, setNetworkLogs] = useState<NetworkEntry[]>([
    {
      id: 'n1',
      method: 'POST',
      url: '/api/plan',
      status: 200,
      latencyMs: 118,
      payloadPreview: '{"files":["plan.ts","build.ts"],"status":"ready"}',
      timestamp: '22:04:12',
    },
    {
      id: 'n2',
      method: 'POST',
      url: '/api/build',
      status: 429,
      latencyMs: 24,
      payloadPreview: '{"status":429,"code":"RATE_LIMIT","retryAfter":4}',
      timestamp: '22:04:08',
    },
    {
      id: 'n3',
      method: 'GET',
      url: '/api/missing',
      status: 404,
      latencyMs: 9,
      payloadPreview: '{"status":404,"code":"NOT_FOUND","target":"/api/missing"}',
      timestamp: '22:03:55',
    },
  ]);

  const [serverLogs, setServerLogs] = useState<ServerLogLine[]>([
    { id: 'srv-1', text: '$ tsx server.ts', tone: 'default' },
    { id: 'srv-2', text: '[forge-server] Listening on http://localhost:3000 (JSON-only /api/* error handler active)', tone: 'tertiary' },
    { id: 'srv-3', text: '[forge-server] Native offline planner ready', tone: 'default' },
  ]);

  const [terminalHistory, setTerminalHistory] = useState<TerminalEntry[]>([
    { id: 'term-1', cmd: 'npm test -- api.spec.ts', output: 'PASS 4/4 JSON error assertions (112ms)', exitCode: 0 },
    { id: 'term-2', cmd: 'curl -i localhost:3000/api/missing', output: 'HTTP/1.1 404 Not Found · application/json', exitCode: 1 },
  ]);

  const [sqlResult, setSqlResult] = useState<{
    columns: string[];
    rows: Array<Record<string, unknown>>;
    rowCount: number;
    latencyMs: number;
  }>({
    columns: ['id', 'status', 'latency_ms'],
    rows: [
      { id: 'bld_142', status: '200 OK', latency_ms: 118 },
      { id: 'bld_141', status: '429 Retry', latency_ms: 2040 },
      { id: 'bld_140', status: '200 OK', latency_ms: 134 },
    ],
    rowCount: 3,
    latencyMs: 11,
  });

  const navigate = useCallback((next: RoutePath) => {
    setRoute(next);
    if (window.location.pathname !== next) {
      window.history.pushState({}, '', next);
    }
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(resolveRouteFromPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Countdown timer when 429 cooldown is active
  useEffect(() => {
    if (!cooldown.active || cooldown.retryAfterSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => {
        if (prev.retryAfterSec <= 1) {
          return { ...prev, active: false, retryAfterSec: 0 };
        }
        return { ...prev, retryAfterSec: prev.retryAfterSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown.active, cooldown.retryAfterSec]);

  const logConsole = useCallback(
    (source: string, message: string, tone: ConsoleEntry['tone'] = 'primary') => {
      setConsoleLogs((prev) => [
        {
          id: `c_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
          source,
          message,
          tone,
          timestamp: nowHHMM(),
        },
        ...prev.slice(0, 49),
      ]);
    },
    []
  );

  const logNetwork = useCallback((entry: NetworkEntry) => {
    setNetworkLogs((prev) => [entry, ...prev.slice(0, 49)]);
  }, []);

  const logServer = useCallback((text: string, tone: ServerLogLine['tone'] = 'default') => {
    setServerLogs((prev) => [
      ...prev.slice(-49),
      {
        id: `srv_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
        text,
        tone,
      },
    ]);
  }, []);

  const addTerminalEntry = useCallback((entry: TerminalEntry) => {
    setTerminalHistory((prev) => [...prev.slice(-49), entry]);
  }, []);

  const clearTerminal = useCallback(() => {
    setTerminalHistory([]);
  }, []);

  // Hydrate connectors, datasets, AI status, designs, and build history from server on boot
  useEffect(() => {
    void (async () => {
      const [connRes, dsRes, aiRes, designRes, buildsRes] = await Promise.all([
        fetchJsonSafe<{ ok: boolean; connectors: ConnectorRecord[] }>('/api/connectors', {
          onNetworkLog: logNetwork,
          onCooldown: setCooldown,
        }),
        fetchJsonSafe<{ ok: boolean; datasets: DatasetRecord[] }>('/api/datasets', {
          onNetworkLog: logNetwork,
          onCooldown: setCooldown,
        }),
        fetchJsonSafe<{ ok: boolean; configured: boolean; model: string; message: string }>('/api/ai/status', {
          onNetworkLog: logNetwork,
        }),
        fetchJsonSafe<{ ok: boolean; designs: DesignSpec[] }>('/api/designs', {
          onNetworkLog: logNetwork,
        }),
        fetchJsonSafe<{ ok: boolean; builds: PersistedBuildSummary[] }>('/api/store/builds', {
          onNetworkLog: logNetwork,
        }),
      ]);
      if (connRes.ok && connRes.data?.connectors) {
        setConnectors(connRes.data.connectors);
      }
      if (dsRes.ok && dsRes.data?.datasets) {
        setDatasets(dsRes.data.datasets);
      }
      if (aiRes.ok && aiRes.data) {
        setAiStatus({
          configured: Boolean(aiRes.data.configured),
          model: aiRes.data.model,
          message: aiRes.data.message,
        });
      }
      if (designRes.ok && designRes.data?.designs && designRes.data.designs.length > 0) {
        setActiveDesign((prev) => prev || designRes.data!.designs[0]);
      }
      if (buildsRes.ok && buildsRes.data?.builds) {
        setPersistedBuilds(buildsRes.data.builds);
      }
      const rcpRes = await fetchJsonSafe<{ ok: boolean; recipes: LearnedRecipe[] }>('/api/recipes', {
        onNetworkLog: logNetwork,
      });
      if (rcpRes.ok && rcpRes.data?.recipes && rcpRes.data.recipes.length > 0) {
        setLearnedRecipes(rcpRes.data.recipes);
        try {
          window.localStorage.setItem('forge_learned_recipes_v1', JSON.stringify(rcpRes.data.recipes));
        } catch {
          // ignore storage errors
        }
      }
    })();
  }, [logNetwork]);

  const handleSelectPreset = (presetId: PresetId) => {
    const p = PORTFOLIO_PRESETS[presetId];
    setActivePreset(presetId);
    setBlueprint(p.blueprint);
    setPlanTasks(p.tasks);
    setFiles(p.workspaceFiles);
    setSelectedFile(p.focusFile);
    setDiffPatch({ ...p.diffPatch, resolved: false });
    setPreviewHtmlOverride(null);
    setPlanDecision(null);
    setPreviewRefreshKey((k) => k + 1);
    logConsole('forge', `Loaded preset: ${p.title} (${p.workspaceFiles.length} files)`, 'primary');
    logServer(`[forge-preset] Switched workspace to "${p.title}" (${p.workspaceFiles.length} files)`, 'default');
  };

  const handleAddTask = (label: string) => {
    setPlanTasks((prev) => [
      ...prev,
      { id: `t_${Date.now()}_${Math.random().toString(16).slice(2, 5)}`, label, status: 'Todo' },
    ]);
    logConsole('plan', `Added task: ${label}`, 'primary');
  };

  const handleUpdateTask = (id: string, patch: Partial<PlanTask>) => {
    setPlanTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleDeleteTask = (id: string) => {
    setPlanTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleMoveTask = (id: string, dir: 'up' | 'down') => {
    setPlanTasks((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      if (idx === -1) return prev;
      const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      return next;
    });
  };

  const handleNewChat = () => {
    setActivePreset(null);
    setEntryMessages([]);
    setWsMessages([]);
    setBlueprint(INITIAL_BLUEPRINT);
    setPlanTasks(INITIAL_PLAN_TASKS);
    setPlanDecision(null);
    setBuildResult(null);
    setActiveDesign(null);
    setAiError(null);
    setBundleError(null);
    setPreviewHtmlOverride(null);
    setLastBuildId(null);
    setStreamState({
      active: false,
      phase: 'idle',
      steps: [],
      activeFile: null,
      completedFiles: [],
      bundleId: null,
      chunksReceived: 0,
    });
    logConsole('forge', 'Started a new clean chat session', 'primary');
  };

  const refreshPersistedBuilds = useCallback(async () => {
    const res = await fetchJsonSafe<{ ok: boolean; builds: PersistedBuildSummary[] }>('/api/store/builds', {
      onNetworkLog: logNetwork,
    });
    if (res.ok && res.data?.builds) {
      setPersistedBuilds(res.data.builds);
    }
  }, [logNetwork]);

  const handleGenerateDesign = async (prompt: string, stylePreset: string) => {
    setAiError(null);
    setIsDesigning(true);
    setLastPromptText(prompt);
    logConsole('design', `Generating Design Studio spec (${stylePreset})…`, 'secondary');

    const res = await fetchJsonSafe<{ ok: boolean; design: DesignSpec }>('/api/design', {
      method: 'POST',
      body: JSON.stringify({ prompt, stylePreset }),
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });
    setIsDesigning(false);

    if (res.ok && res.data?.design) {
      setActiveDesign(res.data.design);
      logConsole(
        'design',
        `Design Studio ready: "${res.data.design.title}" (${res.data.design.screens.length} screens, ${res.data.design.architectureNodes.length} nodes)`,
        'tertiary'
      );
      logServer(`[forge-design] Saved design ${res.data.design.id} to disk store`, 'tertiary');
    } else {
      const msg = res.error || 'Could not generate design. Verify GEMINI_API_KEY in Settings > Secrets.';
      setAiError(msg);
      logConsole('design', msg, 'error');
      logServer(`[forge-design] ERROR: ${msg}`, 'error');
    }
  };

  const handleUpdateDesign = (next: DesignSpec) => {
    setActiveDesign(next);
  };

  const handleBuildFromDesign = async (spec: DesignSpec) => {
    setAiError(null);
    setBundleError(null);
    setPromptMode('build');
    setIsBuilding(true);
    setStreamState({
      active: true,
      phase: 'thinking',
      steps: [{ step: 1, text: `Translating "${spec.title}" design tokens into React/TSX…`, done: false }],
      activeFile: null,
      completedFiles: [],
      bundleId: null,
      chunksReceived: 0,
    });

    const streamBuffers = new Map<string, string>();
    const res = await streamAiBuild({
      prompt: spec.prompt,
      designId: spec.id,
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
      onEvent: (ev) => {
        if (ev.type === 'thinking') {
          setStreamState((prev) => ({
            ...prev,
            phase: 'thinking',
            steps: [...prev.steps.map((s) => ({ ...s, done: true })), { step: prev.steps.length + 1, text: ev.text, done: false }],
          }));
          return;
        }
        if (ev.type === 'file_start') {
          streamBuffers.set(ev.path, '');
          setSelectedFile(ev.path);
          setStreamState((prev) => ({
            ...prev,
            phase: 'streaming',
            steps: prev.steps.map((s) => ({ ...s, done: true })),
            completedFiles:
              prev.activeFile && !prev.completedFiles.includes(prev.activeFile)
                ? [...prev.completedFiles, prev.activeFile]
                : prev.completedFiles,
            activeFile: ev.path,
          }));
          setFiles((prev) => {
            const exists = prev.some((f) => f.path === ev.path);
            if (exists) return prev.map((f) => (f.path === ev.path ? { ...f, content: '' } : f));
            const name = ev.path.split('/').pop() || ev.path;
            return [
              ...prev,
              { path: ev.path, name, langBadge: name.endsWith('.css') ? 'CSS' : 'TS', langColor: name.endsWith('.css') ? 'tertiary' : 'primary', content: '' },
            ];
          });
          return;
        }
        if (ev.type === 'file_chunk') {
          const nextContent = (streamBuffers.get(ev.path) || '') + ev.code;
          streamBuffers.set(ev.path, nextContent);
          setFiles((prev) => prev.map((f) => (f.path === ev.path ? { ...f, content: nextContent } : f)));
          setStreamState((prev) => ({ ...prev, chunksReceived: prev.chunksReceived + 1 }));
          return;
        }
        if (ev.type === 'done') {
          setLastBuildId(ev.bundleId);
          setFiles(
            ev.files.map((f) => {
              const name = f.path.split('/').pop() || f.path;
              const lower = name.toLowerCase();
              const langBadge = lower.endsWith('.css') ? 'CSS' : lower.endsWith('.json') ? 'JSON' : lower.endsWith('.html') ? 'HTML' : 'TS';
              return { path: f.path, name, langBadge, langColor: langBadge === 'CSS' ? 'tertiary' : 'primary', content: f.content };
            })
          );
          if (ev.files[0]) setSelectedFile(ev.files[0].path);
          if (ev.entryHtml) {
            setPreviewHtmlOverride(ev.entryHtml);
            setPreviewRefreshKey((k) => k + 1);
          }
          if (ev.bundleError) setBundleError(ev.bundleError);
          setStreamState((prev) => ({
            ...prev,
            active: false,
            phase: 'done',
            steps: prev.steps.map((s) => ({ ...s, done: true })),
            activeFile: null,
            bundleId: ev.bundleId,
          }));
          logConsole('build', `AI built ${ev.fileCount} React file(s) from "${spec.title}" (${ev.sizeKb} KB)`, 'tertiary');
          void refreshPersistedBuilds();
        }
      },
    });

    setIsBuilding(false);
    if (!res.ok) {
      const msg = res.error || 'AI build failed. Verify GEMINI_API_KEY in Settings > Secrets.';
      setAiError(msg);
      setStreamState((prev) => ({ ...prev, active: false, phase: 'error', activeFile: null }));
      logConsole('build', msg, 'error');
    } else if (route !== '/workspace') {
      navigate('/workspace');
    }
  };

  const handleRebundlePreview = async () => {
    setBundleError(null);
    setIsBundling(true);
    const res = await fetchJsonSafe<{ ok: boolean; html: string; error: string | null; bytes: number }>('/api/preview/bundle', {
      method: 'POST',
      body: JSON.stringify({
        title: activeDesign?.title || buildResult?.domainTitle || 'Forge Live App',
        files: files.map((f) => ({ path: f.path, content: f.content })),
      }),
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });
    setIsBundling(false);

    if (res.ok && res.data?.html) {
      setPreviewHtmlOverride(res.data.html);
      setPreviewRefreshKey((k) => k + 1);
      logConsole('preview', `Bundled live React preview (${(res.data.bytes / 1024).toFixed(1)} KB)`, 'tertiary');
    } else {
      const msg = res.data?.error || res.error || 'Could not bundle workspace files into React preview.';
      setBundleError(msg);
      logConsole('preview', msg, 'error');
    }
  };

  const handlePlanPrompt = async (prompt: string, target: 'entry' | 'workspace', modeOverride?: PromptMode) => {
    setAiError(null);
    const ts = nowHHMM();
    const effectiveMode = modeOverride || promptMode;
    if (effectiveMode === 'design') {
      await handleGenerateDesign(prompt, 'Precision Dark');
      return;
    }
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      timestamp: ts,
      text: prompt,
    };
    setActivePreset(null);
    setLastPromptText(prompt);
    if (target === 'entry') {
      setEntryMessages((prev) => [...prev, userMsg]);
    } else {
      setWsMessages((prev) => [...prev, userMsg]);
    }

    setIsPlanning(true);
    const res = await fetchJsonSafe<{
      ok: boolean;
      thinking: { durationSec: string; steps: string[] };
      summary: string;
      blueprint: Blueprint;
      decision?: PlanDecision;
      tasks?: PlanTask[];
      latencyMs: number;
    }>('/api/plan', {
      method: 'POST',
      body: JSON.stringify({ prompt, engine }),
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });
    setIsPlanning(false);

    if (res.ok && res.data) {
      setBlueprint(res.data.blueprint);
      if (res.data.decision) {
        setPlanDecision(res.data.decision);
      }
      if (Array.isArray(res.data.tasks) && res.data.tasks.length > 0) {
        setPlanTasks(res.data.tasks);
      }
      const reply: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        timestamp: nowHHMM(),
        text: res.data.summary,
        thinking: res.data.thinking,
        fileChips: res.data.blueprint.filePlan.slice(0, 4),
      };
      if (target === 'entry') {
        setEntryMessages((prev) => [...prev, reply]);
      } else {
        setWsMessages((prev) => [...prev, reply]);
      }
      const chosenCount = res.data.decision?.chosen.length ?? 0;
      logConsole(
        'fetchJsonSafe',
        `POST /api/plan → ${res.data.blueprint.filePlan.length} files, ${chosenCount} components (${res.data.latencyMs}ms)`,
        'tertiary'
      );
      logServer(
        `[forge-plan] Decision brain picked ${chosenCount} blocks · ${res.data.blueprint.filePlan.length} files (${res.data.latencyMs}ms)`,
        'tertiary'
      );

      // In Build mode, immediately stream and materialize the live interactive preview!
      if (effectiveMode === 'build') {
        await executePlanAndBuild(prompt, target, {
          stayOnPage: target === 'entry',
          overrideFiles: res.data.blueprint.filePlan.map((f) => f.path),
          overrideSchema: res.data.blueprint.dbSchema,
          overrideRoutes: res.data.blueprint.routeScope,
        });
      }
    } else {
      logConsole('error', res.error || 'Failed to plan request', 'error');
    }
  };

  const handleSaveBlueprint = (patch: { files: string; db: string; routes: string }) => {
    const parsedFiles = patch.files
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((p) => ({
        path: p.includes('/') ? p : `src/${p}`,
        delta: '+42',
        tone: 'add' as const,
      }));
    const parsedDb = patch.db
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setBlueprint((prev) => ({
      ...prev,
      filePlan: parsedFiles.length > 0 ? parsedFiles : prev.filePlan,
      dbSchema: parsedDb.length > 0 ? parsedDb : prev.dbSchema,
      routeScope: patch.routes || prev.routeScope,
    }));
    logConsole('forge', 'Saved inline blueprint edits', 'primary');
  };

  const handleRunSql = async (sql: string) => {
    const res = await fetchJsonSafe<{
      ok: boolean;
      columns: string[];
      rows: Array<Record<string, unknown>>;
      rowCount: number;
      latencyMs: number;
    }>('/api/query', {
      method: 'POST',
      body: JSON.stringify({ sql }),
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });
    if (res.ok && res.data) {
      setSqlResult({
        columns: res.data.columns,
        rows: res.data.rows,
        rowCount: res.data.rowCount,
        latencyMs: res.data.latencyMs,
      });
      logConsole('db', `Executed SQL query on postgres://*** (${res.data.rowCount} rows, ${res.data.latencyMs}ms)`, 'primary');
      logServer(`[forge-query] POST /api/query → ${res.data.rowCount} rows (${res.data.latencyMs}ms)`, 'tertiary');
    } else {
      logConsole('db', res.error || 'SQL query rejected', 'error');
      logServer(`[forge-query] REJECTED: ${res.error || 'Query error'}`, 'error');
    }
  };

  const getActivePrompt = (target: 'entry' | 'workspace'): string => {
    if (activePreset) return PORTFOLIO_PRESETS[activePreset].prompt;
    const list = target === 'entry' ? entryMessages : wsMessages;
    const lastUser = [...list].reverse().find((m) => m.role === 'user');
    return lastUser?.text || 'Plan and build the Forge API gateway with JSON-only 400/404/429/500 responses and masked connectors.';
  };

  const executePlanAndBuild = async (
    promptText: string,
    target: 'entry' | 'workspace',
    opts?: {
      stayOnPage?: boolean;
      overrideFiles?: string[];
      overrideSchema?: string[];
      overrideRoutes?: string;
    }
  ) => {
    // Persist the currently active (possibly user-edited!) blueprint before streaming the build
    setIsBuilding(true);
    setLastPromptText(promptText);
    const resolvedFiles = opts?.overrideFiles ?? blueprint.filePlan.map((f) => f.path);
    const resolvedSchema = opts?.overrideSchema ?? blueprint.dbSchema;
    const resolvedRoutes = opts?.overrideRoutes ?? blueprint.routeScope;
    logServer(`[forge-engine] Streaming active plan (${resolvedFiles.length} files · ${engine})`, 'default');

    // Only navigate to /workspace when explicitly opening IDE (not when showing live result inline on /)
    if (target === 'entry' && !opts?.stayOnPage) {
      navigate('/workspace');
    }

    setStreamState({
      active: true,
      phase: 'thinking',
      steps: [],
      activeFile: null,
      completedFiles: [],
      bundleId: null,
      chunksReceived: 0,
    });

    const streamBuffers = new Map<string, string>();
    const streamRes = await streamBuild({
      body: {
        target: 'workspace',
        prompt: promptText,
        presetId: activePreset || undefined,
        files: resolvedFiles,
        dbSchema: resolvedSchema,
        routeScope: resolvedRoutes,
      },
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
      onEvent: (event) => {
        if (event.type === 'thinking') {
          setStreamState((prev) => {
            const marked = prev.steps.map((s) => ({ ...s, done: true }));
            const exists = marked.some((s) => s.step === event.step);
            return {
              ...prev,
              active: true,
              phase: 'thinking',
              steps: exists
                ? marked.map((s) => (s.step === event.step ? { step: event.step, text: event.text, done: false } : s))
                : [...marked, { step: event.step, text: event.text, done: false }],
            };
          });
          return;
        }

        if (event.type === 'file_start') {
          streamBuffers.set(event.path, '');
          setSelectedFile(event.path);
          setStreamState((prev) => ({
            ...prev,
            active: true,
            phase: 'streaming',
            steps: prev.steps.map((s) => ({ ...s, done: true })),
            completedFiles:
              prev.activeFile && !prev.completedFiles.includes(prev.activeFile)
                ? [...prev.completedFiles, prev.activeFile]
                : prev.completedFiles,
            activeFile: event.path,
          }));
          setFiles((prev) => {
            const exists = prev.some((f) => f.path === event.path);
            if (exists) {
              return prev.map((f) => (f.path === event.path ? { ...f, content: '' } : f));
            }
            const name = event.path.split('/').pop() || event.path;
            const lower = name.toLowerCase();
            const langBadge = lower.endsWith('.ts') || lower.endsWith('.tsx')
              ? 'TS'
              : lower.endsWith('.js')
              ? 'JS'
              : lower.endsWith('.py')
              ? 'PY'
              : lower.endsWith('.sql')
              ? 'SQL'
              : lower.endsWith('.html')
              ? 'HTML'
              : lower.endsWith('.css')
              ? 'CSS'
              : lower.endsWith('.go')
              ? 'GO'
              : lower.endsWith('.rs')
              ? 'RS'
              : 'TXT';
            const langColor: WorkspaceFile['langColor'] =
              langBadge === 'TS' || langBadge === 'HTML'
                ? 'primary'
                : langBadge === 'JS' || langBadge === 'SQL' || langBadge === 'RS'
                ? 'secondary'
                : langBadge === 'PY' || langBadge === 'CSS' || langBadge === 'GO'
                ? 'tertiary'
                : 'outline';
            return [...prev, { path: event.path, name, langBadge, langColor, content: '' }];
          });
          return;
        }

        if (event.type === 'file_chunk') {
          const nextContent = (streamBuffers.get(event.path) || '') + event.code;
          streamBuffers.set(event.path, nextContent);
          setFiles((prev) =>
            prev.map((f) => (f.path === event.path ? { ...f, content: nextContent } : f))
          );
          setStreamState((prev) => ({
            ...prev,
            chunksReceived: prev.chunksReceived + 1,
          }));
          return;
        }

        if (event.type === 'log') {
          if (event.channel === 'server') {
            logServer(event.line, 'tertiary');
          } else if (event.channel === 'terminal') {
            addTerminalEntry({
              id: `term_${Date.now()}_${Math.random().toString(16).slice(2, 5)}`,
              cmd: `forge build --stream`,
              output: event.line,
              exitCode: 0,
            });
          } else {
            logConsole('stream', event.line, 'primary');
          }
          return;
        }

        if (event.type === 'done') {
          setLastBuildId(event.buildId || event.bundleId);
          if (Array.isArray(event.generatedFiles) && event.generatedFiles.length > 0) {
            setFiles(event.generatedFiles);
          }
          if (event.diffs) {
            setDiffPatch({ ...event.diffs, resolved: false });
          }
          if (event.decision) {
            setPlanDecision(event.decision);
          }
          if (event.result) {
            setBuildResult(event.result);
          }
          // Reload Preview iframe ONLY after "done"
          if (event.previewHtml) {
            setPreviewHtmlOverride(event.previewHtml);
            setPreviewRefreshKey((k) => k + 1);
          }
          setPlanTasks((prev) =>
            prev.map((t) => (t.status === 'Building' || t.status === 'Todo' ? { ...t, status: 'Verified' } : t))
          );
          setStreamState((prev) => ({
            ...prev,
            active: false,
            phase: 'done',
            steps: prev.steps.map((s) => ({ ...s, done: true })),
            completedFiles:
              prev.activeFile && !prev.completedFiles.includes(prev.activeFile)
                ? [...prev.completedFiles, prev.activeFile]
                : prev.completedFiles,
            activeFile: null,
            bundleId: event.bundleId,
          }));
          logConsole('build', event.message, 'tertiary');
          void handleRunSql('SELECT id, status, latency_ms FROM builds ORDER BY id DESC LIMIT 5;');
        }
      },
    });

    setIsBuilding(false);

    if (!streamRes.ok) {
      setStreamState((prev) => ({ ...prev, active: false, phase: 'error', activeFile: null }));
      logConsole('build', streamRes.error || 'Build stream failed', 'error');
      logServer(`[forge-stream] ERROR: ${streamRes.error || 'Build stream failed'}`, 'error');
      addTerminalEntry({
        id: `term_${Date.now()}_build_err`,
        cmd: 'forge build --stream',
        output: streamRes.error || 'Build stream failed',
        exitCode: 1,
      });
    }
  };

  const handleApproveBuild = async () => {
    await executePlanAndBuild(getActivePrompt('workspace'), 'workspace');
  };

  const handleApproveAndOpenIde = async () => {
    await executePlanAndBuild(getActivePrompt('entry'), 'entry');
  };

  const handleLoadEntryInPreview = () => {
    const html = buildResult?.entryHtml || previewHtmlOverride;
    if (html) {
      setPreviewHtmlOverride(html);
      setPreviewRefreshKey((k) => k + 1);
      logConsole('preview', `Loaded build entry ${buildResult?.bundleId || lastBuildId || ''} in Preview iframe`, 'tertiary');
      logServer(`[forge-preview] Loaded ${buildResult?.domainTitle || 'generated entry'} into sandboxed Preview`, 'tertiary');
    }
    if (route !== '/workspace') {
      navigate('/workspace');
    }
  };

  const handleSaveAsRecipe = async (): Promise<boolean> => {
    if (!buildResult) return false;
    const payload = {
      prompt: lastPromptText || getActivePrompt(route === '/' ? 'entry' : 'workspace'),
      domain: buildResult.domain,
      components: buildResult.chosenComponents.map((c) => c.id),
      routes: buildResult.routes,
      files: files.map((f) => f.path),
    };
    const res = await fetchJsonSafe<{ ok: boolean; recipe: LearnedRecipe; count: number }>('/api/recipes', {
      method: 'POST',
      body: JSON.stringify(payload),
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });
    const saved: LearnedRecipe =
      res.ok && res.data?.recipe
        ? res.data.recipe
        : {
            id: `rcp_local_${Date.now().toString(36)}`,
            ...payload,
            createdAt: new Date().toISOString(),
          };
    setLearnedRecipes((prev) => {
      const filtered = prev.filter((r) => r.prompt.toLowerCase() !== saved.prompt.toLowerCase());
      const next = [saved, ...filtered];
      try {
        window.localStorage.setItem('forge_learned_recipes_v1', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    logConsole('recipes', `Saved learned recipe "${saved.domain}" (${saved.components.length} components)`, 'tertiary');
    return true;
  };

  const handleExportRecipesJsonl = () => {
    const content = learnedRecipes.map((r) => JSON.stringify(r)).join('\n');
    const blob = new Blob([content ? `${content}\n` : ''], { type: 'application/x-ndjson;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'forge-learned-recipes.jsonl';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    logConsole('recipes', `Exported ${learnedRecipes.length} learned recipe(s) as JSONL`, 'tertiary');
  };

  const handleUpdateFileContent = (path: string, content: string) => {
    setFiles((prev) => prev.map((f) => (f.path === path ? { ...f, content } : f)));
  };

  const handleAcceptDiff = () => {
    setFiles((prev) => {
      const exists = prev.some((f) => f.path === diffPatch.filePath);
      if (exists) {
        return prev.map((f) => (f.path === diffPatch.filePath ? { ...f, content: diffPatch.appliedContent } : f));
      }
      return prev;
    });
    setSelectedFile(diffPatch.filePath);
    setDiffPatch((prev) => ({ ...prev, resolved: true }));
    logConsole('forge', `Accepted diff for ${diffPatch.filePath} · Saved`, 'tertiary');
  };

  const handleRejectDiff = () => {
    setDiffPatch((prev) => ({ ...prev, resolved: true }));
    logConsole('forge', `Rejected diff for ${diffPatch.filePath}`, 'secondary');
  };

  const handleUploadDataset = async (payload: {
    name: string;
    source: 'CSV' | 'JSONL';
    rows: number;
    columns: DatasetColumn[];
  }): Promise<DatasetRecord | null> => {
    const res = await fetchJsonSafe<{ ok: boolean; dataset: DatasetRecord }>('/api/datasets', {
      method: 'POST',
      body: JSON.stringify(payload),
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });
    if (res.ok && res.data?.dataset) {
      setDatasets((prev) => [res.data!.dataset, ...prev]);
      logConsole('datasets', `Uploaded ${res.data.dataset.name} (${res.data.dataset.rows} rows)`, 'tertiary');
      return res.data.dataset;
    }
    return null;
  };

  const handleInspectSchema = async (uri: string): Promise<{ rows: number; columns: DatasetColumn[] } | null> => {
    const res = await fetchJsonSafe<{ ok: boolean; rows: number; columns: DatasetColumn[] }>('/api/datasets/inspect', {
      method: 'POST',
      body: JSON.stringify({ uri }),
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });
    if (res.ok && res.data) {
      logConsole('datasets', `Inspected schema for ${uri} (${res.data.rows.toLocaleString()} rows)`, 'primary');
      return { rows: res.data.rows, columns: res.data.columns };
    }
    return null;
  };

  const handleRotateSecret = async (payload: { keyName: string; rawSecret: string }): Promise<ConnectorRecord | null> => {
    const res = await fetchJsonSafe<{ ok: boolean; connector: ConnectorRecord }>('/api/connectors/rotate', {
      method: 'POST',
      body: JSON.stringify(payload),
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });
    if (res.ok && res.data?.connector) {
      const updated = res.data.connector;
      setConnectors((prev) => {
        const exists = prev.some((c) => c.id === updated.id);
        return exists ? prev.map((c) => (c.id === updated.id ? updated : c)) : [updated, ...prev];
      });
      logConsole('connectors', `Rotated masked env secret ${updated.keyName} & verified 200 OK`, 'tertiary');
      return updated;
    }
    return null;
  };

  const handleTestConnector = async (id: string) => {
    const res = await fetchJsonSafe<{ ok: boolean; id: string; status: string; latencyMs: number }>('/api/connectors/test', {
      method: 'POST',
      body: JSON.stringify({ id }),
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });
    if (res.ok && res.data) {
      setConnectors((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: res.data!.status, latencyMs: res.data!.latencyMs } : c))
      );
      logConsole('connectors', `Connector ${id} verified: ${res.data.status}`, 'tertiary');
    }
  };



  const handleRunMiniPlayground = async (params: { systemPrompt: string; temperature: number }): Promise<string> => {
    const res = await fetchJsonSafe<{ ok: boolean; output: Record<string, unknown>; ttftMs: number }>('/api/playground/stream', {
      method: 'POST',
      body: JSON.stringify({
        model: engine === 'rule-planner' ? 'rule-planner' : 'forge-engine-v1',
        systemPrompt: params.systemPrompt,
        prompt: 'Verify /api/plan and /api/build JSON envelope.',
        temperature: params.temperature,
        topP: 0.95,
      }),
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });
    if (res.ok && res.data) {
      logConsole('playground', `Stream test completed in ${res.data.ttftMs}ms`, 'tertiary');
      return JSON.stringify(res.data.output, null, 2);
    }
    return res.error || 'Stream error';
  };

  const handleTrigger429Demo = async () => {
    const runId = `demo_${Date.now()}`;
    logConsole('backoff', 'Triggering transient 429 on /api/test/429 to verify exponential backoff...', 'secondary');
    const res = await fetchJsonSafe<{ ok: boolean; attempts: number; message: string }>(`/api/test/429?runId=${runId}`, {
      maxRetries: 2,
      baseDelayMs: 1000,
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });
    if (res.ok) {
      logConsole('backoff', `Recovered after ${res.attempts} attempts → 200 OK`, 'tertiary');
    }
  };

  const handleRunAllQa = async () => {
    setQaChecks((prev) => prev.map((c) => ({ ...c, status: 'RUNNING', detail: 'Probing endpoint…' })));
    logServer('[forge-qa] Executing POST /api/qa/run (live 400/404/429/500 checks)…', 'default');

    const res = await fetchJsonSafe<{
      ok: boolean;
      passed: number;
      total: number;
      checks: QaCheckItem[];
      latencyMs: number;
    }>('/api/qa/run', {
      method: 'POST',
      onNetworkLog: logNetwork,
      onCooldown: setCooldown,
    });

    if (res.ok && res.data?.checks) {
      setQaChecks(res.data.checks);
      const passed = res.data.passed;
      const total = res.data.total;
      setPlanTasks((prev) =>
        prev.map((t) => (t.id === 't3' || t.id === 't4' ? { ...t, status: passed === total ? 'Verified' : 'Blocked' } : t))
      );
      logConsole('qa', `QA Tester: ${passed}/${total} live API & security checks passed (${res.data.latencyMs}ms)`, passed === total ? 'tertiary' : 'secondary');
      logServer(`[forge-qa] Completed ${passed}/${total} checks PASS (${res.data.latencyMs}ms)`, passed === total ? 'tertiary' : 'secondary');
      addTerminalEntry({
        id: `term_${Date.now()}_qa`,
        cmd: 'forge qa --run',
        output: `${passed}/${total} PASS (400/404/429/500 JSON + secret mask) · ${res.data.latencyMs}ms`,
        exitCode: passed === total ? 0 : 1,
      });
    } else {
      setQaChecks((prev) =>
        prev.map((c) => ({ ...c, status: 'FAIL', detail: res.error || 'QA runner failed' }))
      );
      logConsole('qa', res.error || 'QA runner failed', 'error');
      logServer(`[forge-qa] ERROR: ${res.error || 'QA runner failed'}`, 'error');
      addTerminalEntry({
        id: `term_${Date.now()}_qa_err`,
        cmd: 'forge qa --run',
        output: res.error || 'QA runner failed',
        exitCode: 1,
      });
    }
  };

  return (
    <>
      {route === '/' && (
        <ChatEntryView
          engine={engine}
          onEngineChange={setEngine}
          promptMode={promptMode}
          onPromptModeChange={setPromptMode}
          aiStatus={aiStatus}
          aiError={aiError}
          onClearAiError={() => setAiError(null)}
          activeDesign={activeDesign}
          isDesigning={isDesigning}
          onGenerateDesign={handleGenerateDesign}
          onUpdateDesign={handleUpdateDesign}
          onBuildFromDesign={handleBuildFromDesign}
          messages={entryMessages}
          blueprint={blueprint}
          planDecision={planDecision}
          buildResult={buildResult}
          planTasks={planTasks}
          activePreset={activePreset}
          isPlanning={isPlanning}
          isBuilding={isBuilding}
          streamState={streamState}
          onNewChat={handleNewChat}
          onSelectPreset={handleSelectPreset}
          onSendPrompt={(p, mode) => handlePlanPrompt(p, 'entry', mode)}
          onSaveBlueprint={handleSaveBlueprint}
          onAddTask={handleAddTask}
          onUpdateTask={handleUpdateTask}
          onDeleteTask={handleDeleteTask}
          onMoveTask={handleMoveTask}
          onOpenIde={handleApproveAndOpenIde}
          onSaveAsRecipe={handleSaveAsRecipe}
          onLoadEntryInPreview={handleLoadEntryInPreview}
          onOpenWorkspace={() => navigate('/workspace')}
          onOpenModal={() => setModalOpen(true)}
          onOpenPlayground={() => navigate('/playground')}
        />
      )}

      {route === '/workspace' && (
        <WorkspaceView
          engine={engine}
          onEngineChange={setEngine}
          messages={wsMessages}
          blueprint={blueprint}
          planDecision={planDecision}
          buildResult={buildResult}
          planTasks={planTasks}
          files={files}
          selectedFile={selectedFile}
          diffPatch={diffPatch}
          activePreset={activePreset || 'default'}
          datasets={datasets}
          connectors={connectors}
          learnedRecipesCount={learnedRecipes.length}
          consoleLogs={consoleLogs}
          networkLogs={networkLogs}
          serverLogs={serverLogs}
          terminalHistory={terminalHistory}
          lastBuildId={lastBuildId}
          previewHtmlOverride={previewHtmlOverride}
          previewRefreshKey={previewRefreshKey}
          isBuilding={isBuilding}
          streamState={streamState}
          cooldown={cooldown}
          qaChecks={qaChecks}
          sqlResult={sqlResult}
          onBackChat={() => navigate('/')}
          onNewChat={handleNewChat}
          onOpenPlayground={() => navigate('/playground')}
          onOpenModal={() => setModalOpen(true)}
          onSelectFile={setSelectedFile}
          onUpdateFileContent={handleUpdateFileContent}
          onAcceptDiff={handleAcceptDiff}
          onRejectDiff={handleRejectDiff}
          onLoadPreset={handleSelectPreset}
          onSendPrompt={(p) => handlePlanPrompt(p, 'workspace')}
          onSaveBlueprint={handleSaveBlueprint}
          onAddTask={handleAddTask}
          onUpdateTask={handleUpdateTask}
          onDeleteTask={handleDeleteTask}
          onMoveTask={handleMoveTask}
          onApproveBuild={handleApproveBuild}
          onSaveAsRecipe={handleSaveAsRecipe}
          onExportRecipesJsonl={handleExportRecipesJsonl}
          onLoadEntryInPreview={handleLoadEntryInPreview}
          onRunPlaygroundStream={handleRunMiniPlayground}
          onRotateSecret={handleRotateSecret}
          onRunSql={handleRunSql}
          onRunQa={handleRunAllQa}
          onTrigger429Demo={handleTrigger429Demo}
          onLogConsole={logConsole}
          onAddTerminalEntry={addTerminalEntry}
          onClearTerminal={clearTerminal}
          aiStatus={aiStatus}
          activeDesign={activeDesign}
          isDesigning={isDesigning}
          onGenerateDesign={handleGenerateDesign}
          onUpdateDesign={handleUpdateDesign}
          onBuildFromDesign={handleBuildFromDesign}
          onRebundlePreview={handleRebundlePreview}
          isBundling={isBundling}
          bundleError={bundleError}
          persistedBuilds={persistedBuilds}
        />
      )}

      {route === '/playground' && (
        <PlaygroundView
          onBackWorkspace={() => navigate('/workspace')}
          onBackChat={() => navigate('/')}
          onNetworkLog={logNetwork}
          onCooldown={setCooldown}
        />
      )}

      <DatasetsConnectorsModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        connectors={connectors}
        learnedRecipesCount={learnedRecipes.length}
        onExportRecipesJsonl={handleExportRecipesJsonl}
        onUploadDataset={handleUploadDataset}
        onInspectSchema={handleInspectSchema}
        onRotateSecret={handleRotateSecret}
        onTestConnector={handleTestConnector}
      />
    </>
  );
}
