import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import { DesignStudioPanel } from './DesignStudioPanel';
import { MobileCompanion } from './MobileCompanion';
import { buildPreviewSrcDoc, PORTFOLIO_PRESETS } from '../data/presets';
import { downloadJsonExport, downloadWorkspaceZip } from '../lib/zipExport';
import type {
  AiStatus,
  Blueprint,
  BuildResultManifest,
  BuildStreamState,
  ChatMessage,
  ConnectorRecord,
  ConsoleEntry,
  CooldownState,
  DatasetRecord,
  DesignSpec,
  DiffPatch,
  EngineId,
  NetworkEntry,
  PersistedBuildSummary,
  PlanDecision,
  PlanTask,
  PresetId,
  QaCheckItem,
  ServerLogLine,
  TerminalEntry,
  WorkspaceFile,
} from '../types/forge';

type DrawerTab = 'console' | 'network' | 'server' | 'terminal';

interface SqlResult {
  columns: string[];
  rows: Array<Record<string, unknown>>;
  rowCount: number;
  latencyMs: number;
}

interface WorkspaceViewProps {
  engine: EngineId;
  onEngineChange: (engine: EngineId) => void;
  messages: ChatMessage[];
  blueprint: Blueprint;
  planDecision: PlanDecision | null;
  buildResult: BuildResultManifest | null;
  planTasks: PlanTask[];
  files: WorkspaceFile[];
  selectedFile: string;
  diffPatch: DiffPatch;
  activePreset: PresetId | 'default';
  datasets: DatasetRecord[];
  connectors: ConnectorRecord[];
  consoleLogs: ConsoleEntry[];
  networkLogs: NetworkEntry[];
  serverLogs: ServerLogLine[];
  terminalHistory: TerminalEntry[];
  lastBuildId: string | null;
  previewHtmlOverride: string | null;
  previewRefreshKey: number;
  isBuilding?: boolean;
  streamState: BuildStreamState;
  cooldown: CooldownState;
  qaChecks: QaCheckItem[];
  sqlResult: SqlResult;
  onBackChat: () => void;
  onNewChat?: () => void;
  onOpenPlayground: () => void;
  onOpenModal: () => void;
  onSelectFile: (path: string) => void;
  onUpdateFileContent: (path: string, content: string) => void;
  onAcceptDiff: () => void;
  onRejectDiff: () => void;
  onLoadPreset: (presetId: PresetId) => void;
  onSendPrompt: (prompt: string) => Promise<void>;
  onSaveBlueprint: (patch: { files: string; db: string; routes: string }) => void;
  onAddTask: (label: string) => void;
  onUpdateTask: (id: string, patch: Partial<PlanTask>) => void;
  onDeleteTask: (id: string) => void;
  onMoveTask: (id: string, dir: 'up' | 'down') => void;
  onApproveBuild: () => Promise<void>;
  onLoadEntryInPreview: () => void;
  onRunPlaygroundStream: (params: { systemPrompt: string; temperature: number }) => Promise<string>;
  onRotateSecret: (payload: { keyName: string; rawSecret: string }) => Promise<ConnectorRecord | null>;
  onRunSql: (sql: string) => Promise<void>;
  onRunQa: () => Promise<void>;
  onTrigger429Demo: () => Promise<void>;
  onLogConsole: (source: string, message: string, tone?: ConsoleEntry['tone']) => void;
  onAddTerminalEntry: (entry: TerminalEntry) => void;
  onClearTerminal: () => void;
  learnedRecipesCount?: number;
  onSaveAsRecipe?: () => Promise<boolean>;
  onExportRecipesJsonl?: () => void;
  aiStatus?: AiStatus | null;
  activeDesign?: DesignSpec | null;
  isDesigning?: boolean;
  onGenerateDesign?: (prompt: string, stylePreset: string) => Promise<void>;
  onUpdateDesign?: (next: DesignSpec) => void;
  onBuildFromDesign?: (spec: DesignSpec) => Promise<void>;
  onRebundlePreview?: () => Promise<void>;
  isBundling?: boolean;
  bundleError?: string | null;
  persistedBuilds?: PersistedBuildSummary[];
}

export function WorkspaceView({
  engine,
  onEngineChange,
  messages,
  blueprint,
  planDecision,
  buildResult,
  planTasks,
  files,
  selectedFile,
  diffPatch,
  activePreset,
  datasets,
  connectors,
  consoleLogs,
  networkLogs,
  serverLogs,
  terminalHistory,
  lastBuildId,
  previewHtmlOverride,
  previewRefreshKey,
  isBuilding = false,
  streamState,
  cooldown,
  qaChecks,
  sqlResult,
  onBackChat,
  onNewChat,
  onOpenPlayground,
  onOpenModal,
  onSelectFile,
  onUpdateFileContent,
  onAcceptDiff,
  onRejectDiff,
  onLoadPreset,
  onSendPrompt,
  onSaveBlueprint,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onMoveTask,
  onApproveBuild,
  onLoadEntryInPreview,
  onRunPlaygroundStream,
  onRotateSecret,
  onRunSql,
  onRunQa,
  onTrigger429Demo,
  onLogConsole,
  onAddTerminalEntry,
  onClearTerminal,
  learnedRecipesCount = 0,
  onSaveAsRecipe,
  onExportRecipesJsonl,
  aiStatus,
  activeDesign,
  isDesigning = false,
  onGenerateDesign,
  onUpdateDesign,
  onBuildFromDesign,
  onRebundlePreview,
  isBundling = false,
  bundleError = null,
  persistedBuilds = [],
}: WorkspaceViewProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [planView, setPlanView] = useState<'list' | 'kanban'>('list');
  const [thinkingOpen, setThinkingOpen] = useState<Record<string, boolean>>({});
  const [prompt, setPrompt] = useState('');
  const [deterministicMode, setDeterministicMode] = useState(true);
  const [blueprintStatus, setBlueprintStatus] = useState('Ready to Build');
  const [liveThinkingOpen, setLiveThinkingOpen] = useState(true);

  const [newTaskLabel, setNewTaskLabel] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskText, setEditingTaskText] = useState('');
  const [planEditOpen, setPlanEditOpen] = useState(false);
  const [editFiles, setEditFiles] = useState(() => blueprint.filePlan.map((f) => f.path).join(', '));
  const [editDb, setEditDb] = useState(() => blueprint.dbSchema.join(', '));
  const [editRoutes, setEditRoutes] = useState(() => blueprint.routeScope);

  const [openTabs, setOpenTabs] = useState<string[]>(() => files.slice(0, 4).map((f) => f.path));
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewKey, setPreviewKey] = useState(1);

  const [pgSysPrompt, setPgSysPrompt] = useState(
    'You are Forge Planner. Return strict JSON plans with file diffs and masked connector references.'
  );
  const [pgTemp, setPgTemp] = useState(0.3);
  const [pgOut, setPgOut] = useState('Ready to stream from Forge Engine v1...');
  const [pgRunning, setPgRunning] = useState(false);

  const [rotateOpen, setRotateOpen] = useState(false);
  const [envKeyName, setEnvKeyName] = useState('FORGE_SIGNING_KEY');
  const [envRawValue, setEnvRawValue] = useState('');
  const [rotatePreview, setRotatePreview] = useState('Preview: fg_live_••••••••9x2M');

  const [activeDbTable, setActiveDbTable] = useState<'builds' | 'connectors' | 'eval_runs'>('builds');
  const [sqlInput, setSqlInput] = useState('SELECT id, status, latency_ms FROM builds ORDER BY id DESC LIMIT 5;');
  const [qaRunning, setQaRunning] = useState(false);

  const [drawerTab, setDrawerTab] = useState<DrawerTab>('console');
  const [termInput, setTermInput] = useState('');
  const [recipeSavedFor, setRecipeSavedFor] = useState<string | null>(null);

  const currentFile = files.find((f) => f.path === selectedFile) || files[0];
  const passCount = qaChecks.filter((q) => q.status === 'PASS').length;
  const unresolvedDiffs = diffPatch.resolved ? 0 : diffPatch.lines.length > 0 ? 2 : 0;
  const presetMeta = activePreset === 'default' ? null : PORTFOLIO_PRESETS[activePreset];

  const handleOpenFile = (path: string) => {
    onSelectFile(path);
    setOpenTabs((prev) => (prev.includes(path) ? prev : [...prev.slice(-3), path]));
  };

  useEffect(() => {
    setOpenTabs((prev) => {
      const valid = prev.filter((p) => files.some((f) => f.path === p));
      if (selectedFile && files.some((f) => f.path === selectedFile) && !valid.includes(selectedFile)) {
        return [...valid.slice(-3), selectedFile];
      }
      if (valid.length > 0) return valid;
      return files.slice(0, 4).map((f) => f.path);
    });
  }, [files, selectedFile]);

  useEffect(() => {
    setEditFiles(blueprint.filePlan.map((f) => f.path).join(', '));
    setEditDb(blueprint.dbSchema.join(', '));
    setEditRoutes(blueprint.routeScope);
  }, [blueprint]);

  useEffect(() => {
    if (streamState.active && streamState.activeFile) {
      const target = streamState.activeFile;
      setOpenTabs((prev) => (prev.includes(target) ? prev : [...prev.slice(-3), target]));
      setLiveThinkingOpen(true);
    }
  }, [streamState.active, streamState.activeFile]);

  const cycleTaskStatus = (status: PlanTask['status']): PlanTask['status'] => {
    const order: PlanTask['status'][] = ['Todo', 'Building', 'Verified', 'Blocked'];
    return order[(order.indexOf(status) + 1) % order.length];
  };

  const handleDownloadZip = async () => {
    if (lastBuildId) {
      try {
        const res = await fetch(`/api/build/${encodeURIComponent(lastBuildId)}/zip`);
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `forge-${lastBuildId}.zip`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          onLogConsole('forge', `Downloaded server build archive forge-${lastBuildId}.zip (${(blob.size / 1024).toFixed(1)} KB)`, 'tertiary');
          return;
        }
      } catch {
        // Fallback to client ZIP export
      }
    }
    const info = await downloadWorkspaceZip(files, 'forge-studio');
    onLogConsole('forge', `Prepared workspace archive (${info.count} files, ${info.sizeKb} KB)`, 'primary');
  };

  const handleExportBundle = () => {
    downloadJsonExport(
      {
        project: 'forge-studio',
        engine,
        blueprint,
        datasets: datasets.map((d) => ({ name: d.name, source: d.source, rows: d.rows })),
        connectors: connectors.map((c) => ({ name: c.name, maskedPreview: c.maskedPreview })),
        files: files.map((f) => ({ path: f.path, bytes: f.content.length })),
      },
      'forge-bundle.json'
    );
    onLogConsole('forge', 'Exported Forge bundle configuration (forge-bundle.json)', 'primary');
  };

  const handleApproveAndBuild = async () => {
    setBlueprintStatus('Streaming Build…');
    await onApproveBuild();
    setBlueprintStatus('Build Verified');
  };

  const handleSendLeftPrompt = async () => {
    const clean = prompt.trim();
    if (!clean) return;
    setPrompt('');
    await onSendPrompt(clean);
  };

  const handleRunMiniStream = async () => {
    setPgRunning(true);
    const result = await onRunPlaygroundStream({ systemPrompt: pgSysPrompt, temperature: pgTemp });
    setPgOut(result);
    setPgRunning(false);
  };

  const handleSaveInlineSecret = async () => {
    const key = envKeyName.trim() || 'FORGE_SIGNING_KEY';
    const rotated = await onRotateSecret({ keyName: key, rawSecret: envRawValue });
    if (rotated) {
      setEnvRawValue('');
      setRotatePreview(`Preview: ${rotated.maskedPreview} (200 OK)`);
    }
  };

  const handleSelectDbTable = (table: 'builds' | 'connectors' | 'eval_runs') => {
    setActiveDbTable(table);
    const query =
      table === 'connectors'
        ? 'SELECT id, kind, masked_uri FROM connectors LIMIT 5;'
        : table === 'eval_runs'
        ? 'SELECT id, model, score FROM eval_runs LIMIT 5;'
        : 'SELECT id, status, latency_ms FROM builds ORDER BY id DESC LIMIT 5;';
    setSqlInput(query);
    void onRunSql(query);
  };

  const handleRunAllQa = async () => {
    setQaRunning(true);
    await onRunQa();
    setQaRunning(false);
  };

  const handleTerminalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = termInput.trim();
    if (!cmd) return;
    setTermInput('');
    if (cmd === 'clear') {
      onClearTerminal();
      return;
    }
    let output: string | undefined;
    let exitCode = 0;
    if (cmd === 'help') {
      output = 'Commands: help, ls, npm test, npm run build, curl /api/health, curl -i /api/missing, clear';
    } else if (cmd === 'ls') {
      output = files.map((f) => f.path).join('  ');
    } else if (cmd.startsWith('npm run build')) {
      output = lastBuildId ? `build ${lastBuildId} ready · /api/build/${lastBuildId}/zip` : 'vite build completed · 0 errors';
    } else if (cmd.startsWith('npm test')) {
      output = `${passCount}/${qaChecks.length} JSON-only API assertions passed (400/404/429/500/mask)`;
    } else if (cmd.includes('/api/missing')) {
      output = 'HTTP/1.1 404 Not Found · content-type: application/json · {"status":404,"code":"NOT_FOUND","jsonOnly":true}';
      exitCode = 1;
    } else if (cmd.includes('/api/health')) {
      output = 'HTTP/1.1 200 OK · {"ok":true,"engine":"forge-engine-v1","jsonOnly":true}';
    } else {
      output = `Executed "${cmd}" in Forge offline shell`;
    }
    onAddTerminalEntry({ id: `tl-${Date.now()}`, cmd, output, exitCode });
  };

  const taskStatusClass = (status: PlanTask['status']) =>
    status === 'Verified'
      ? 'border-tertiary/50 text-tertiary bg-tertiary-container/30'
      : status === 'Building'
      ? 'border-secondary/60 text-secondary bg-secondary-container/30'
      : status === 'Blocked'
      ? 'border-error/60 text-error bg-error-container/30'
      : 'border-outline-variant text-on-surface-variant bg-surface-container';

  return (
    <>
      {/* Mobile Companion View (< lg / 390px) */}
      <MobileCompanion
        files={files}
        selectedFile={selectedFile}
        onSelectFile={handleOpenFile}
        consoleLogs={consoleLogs}
        cooldown={cooldown}
        qaChecks={qaChecks}
        activePreset={activePreset}
        previewHtmlOverride={previewHtmlOverride}
        previewRefreshKey={previewRefreshKey}
        streamState={streamState}
        onSendPrompt={onSendPrompt}
        onBuild={handleApproveAndBuild}
        onBackChat={onBackChat}
        onOpenModal={onOpenModal}
        onTrigger429Demo={onTrigger429Demo}
      />

      {/* Desktop Clean 2-Zone Foldable IDE (>= lg) */}
      <div className="hidden lg:flex min-h-screen h-screen flex-col bg-surface text-on-surface overflow-hidden">
        {/* Top Workspace Header */}
        <header className="shrink-0 min-h-[44px] px-gutter-md py-gutter-xs bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button
              type="button"
              onClick={onBackChat}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary forge-transition font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Icon name="arrow_back" className="text-body-sm" />
              <span>Home</span>
            </button>

            {onNewChat && (
              <button
                type="button"
                onClick={onNewChat}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary forge-transition font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Icon name="add" className="text-body-sm text-primary" />
                <span>New Chat</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-expanded={sidebarOpen}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container text-on-surface-variant border border-outline-variant hover:text-on-surface hover:border-primary forge-transition font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Icon name={sidebarOpen ? 'left_panel_close' : 'left_panel_open'} className="text-body-sm text-primary" />
              <span>{sidebarOpen ? 'Fold Chat' : 'Open Chat'}</span>
            </button>

            <div className="flex items-center gap-gutter-xs shrink-0 pl-1">
              <span className="w-6 h-6 rounded bg-primary text-on-primary flex items-center justify-center">
                <Icon name="deployed_code" className="text-body-md" />
              </span>
              <span className="font-headline text-title-md text-on-surface tracking-tight">Forge</span>
            </div>

            <span className="text-outline-variant" aria-hidden="true">/</span>

            <div className="flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface-container border border-outline-variant shrink-0">
              <label htmlFor="model-switcher" className="sr-only">Active Forge Engine</label>
              <select
                id="model-switcher"
                value={engine}
                onChange={(e) => onEngineChange(e.target.value as EngineId)}
                className="bg-transparent border-0 p-0 pr-1 font-label text-label-sm text-primary focus:outline-none cursor-pointer"
              >
                <option value="forge-v1">Forge Engine v1 (Native · Offline)</option>
                <option value="rule-planner">Rule Planner + Templates</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={onOpenModal}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container text-on-surface border border-outline-variant hover:border-tertiary forge-transition font-label text-label-sm whitespace-nowrap cursor-pointer"
            >
              <Icon name="database" className="text-body-sm text-tertiary" />
              <span>Datasets &amp; Stack v2</span>
            </button>
            <button
              type="button"
              onClick={onOpenPlayground}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary forge-transition font-label text-label-sm whitespace-nowrap cursor-pointer"
            >
              <Icon name="science" className="text-body-sm text-primary" />
              <span>Playground</span>
            </button>
            <span
              role="status"
              className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
                isBuilding
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'bg-tertiary-container text-on-tertiary-container'
              }`}
            >
              <Icon name={isBuilding ? 'progress_activity' : 'check_circle'} className={`text-body-sm ${isBuilding ? 'animate-spin' : ''}`} />
              <span>{isBuilding ? 'Building…' : 'Ready'}</span>
            </span>
          </div>
        </header>

        {/* 2-Zone Body: Foldable Chat & Plan Drawer + Preview-First Main Stage */}
        <main
          className={`flex-1 min-h-0 grid overflow-hidden forge-transition ${
            sidebarOpen ? 'grid-cols-[360px_minmax(0,1fr)]' : 'grid-cols-[minmax(0,1fr)]'
          }`}
        >
          {/* ZONE 1: Foldable Chat & Plan Drawer */}
          {sidebarOpen && (
            <aside aria-label="Chat and Plan Drawer" className="flex flex-col min-h-0 h-full bg-surface-container-low border-r border-outline-variant forge-enter">
              <div className="shrink-0 px-gutter-md py-gutter-sm border-b border-outline-variant flex items-center justify-between gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">
                  <Icon name="forum" className="text-body-md text-primary" />
                  <h2 className="font-headline text-title-sm text-on-surface">Chat &amp; Plan</h2>
                </div>
                <span className="font-code text-code-sm text-tertiary">Native · Offline</span>
              </div>

              <div className="flex-1 min-h-0 p-gutter-md flex flex-col gap-gutter-md overflow-y-auto">
                {/* Recent messages */}
                {messages.map((msg) => {
                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="p-gutter-sm rounded bg-surface-container-high border border-outline-variant flex flex-col gap-gutter-xs forge-enter">
                        <div className="flex items-center justify-between">
                          <span className="font-label text-label-sm text-primary">You</span>
                          <span className="font-code text-code-sm text-outline tabular-nums">{msg.timestamp}</span>
                        </div>
                        <p className="font-body text-body-sm text-on-surface text-pretty">{msg.text}</p>
                      </div>
                    );
                  }
                  const expanded = Boolean(thinkingOpen[msg.id]);
                  return (
                    <div key={msg.id} className="p-gutter-sm rounded bg-surface-container border border-outline-variant flex flex-col gap-gutter-sm forge-enter">
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-sm text-tertiary">Forge Engine</span>
                        <span className="font-code text-code-sm text-outline tabular-nums">{msg.timestamp}</span>
                      </div>
                      {msg.thinking && (
                        <div className="rounded bg-surface-container-lowest border border-outline-variant">
                          <button
                            type="button"
                            onClick={() => setThinkingOpen((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))}
                            className="w-full px-gutter-sm py-gutter-xs flex items-center justify-between text-outline hover:text-on-surface font-code text-code-sm cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-gutter-xs">
                              <Icon name="psychology" className="text-body-sm text-secondary" />
                              <span>Thinking · {msg.thinking.durationSec} · {msg.thinking.steps.length} steps</span>
                            </span>
                            <Icon name={expanded ? 'expand_less' : 'expand_more'} className="text-body-sm" />
                          </button>
                          {expanded && (
                            <div className="px-gutter-sm pb-gutter-sm pt-gutter-xs border-t border-outline-variant font-code text-code-sm text-on-surface-variant flex flex-col gap-1">
                              {msg.thinking.steps.map((s, i) => (
                                <p key={i}>{s}</p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      <p className="font-body text-body-sm text-on-surface text-pretty">{msg.text}</p>
                    </div>
                  );
                })}

                {/* Live Streaming Thinking Trace (shimmers while active) */}
                {(streamState.active || streamState.steps.length > 0) && (
                  <div
                    className={`rounded border forge-transition ${
                      streamState.active
                        ? 'bg-surface-container-lowest border-primary/60 forge-shimmer'
                        : 'bg-surface-container-lowest border-tertiary/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setLiveThinkingOpen((prev) => !prev)}
                      className="w-full px-gutter-sm py-gutter-xs flex items-center justify-between gap-gutter-xs font-code text-code-sm cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-gutter-xs min-w-0">
                        <Icon
                          name={streamState.active ? 'progress_activity' : 'check_circle'}
                          className={`text-body-sm shrink-0 ${
                            streamState.active ? 'text-primary animate-spin' : 'text-tertiary'
                          }`}
                        />
                        <span className="truncate text-on-surface">
                          {streamState.active
                            ? `Streaming · ${streamState.steps.filter((s) => s.done).length}/${Math.max(4, streamState.steps.length)} steps`
                            : `Build Done · ${streamState.bundleId || 'verified'}`}
                        </span>
                      </span>
                      <Icon name={liveThinkingOpen ? 'expand_less' : 'expand_more'} className="text-body-sm text-outline shrink-0" />
                    </button>
                    {liveThinkingOpen && (
                      <div className="px-gutter-sm pb-gutter-sm pt-gutter-xs border-t border-outline-variant font-code text-code-sm flex flex-col gap-1">
                        {streamState.steps.map((s) => (
                          <div key={s.step} className="flex items-start gap-gutter-xs">
                            <Icon
                              name={s.done ? 'check_circle' : 'radio_button_checked'}
                              className={`text-body-sm shrink-0 mt-[1px] ${
                                s.done ? 'text-tertiary' : 'text-secondary animate-pulse'
                              }`}
                            />
                            <span className={s.done ? 'text-on-surface-variant' : 'text-on-surface'}>{s.text}</span>
                          </div>
                        ))}
                        {streamState.activeFile && (
                          <div className="pt-1 border-t border-outline-variant/60 flex items-center justify-between text-secondary">
                            <span className="truncate">{streamState.activeFile}</span>
                            <span className="tabular-nums shrink-0">{streamState.chunksReceived} chunks</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Foldable Blueprint & Tasks Accordion */}
                <details open className="forge-details rounded-md bg-surface-container border border-outline-variant">
                  <summary className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-xs select-none">
                    <span className="inline-flex items-center gap-gutter-xs font-headline text-title-sm text-on-surface">
                      <Icon name="chevron_right" className="text-body-md text-primary forge-chevron" />
                      <span>Blueprint &amp; Tasks</span>
                    </span>
                    <span className="font-code text-code-sm text-tertiary">{blueprintStatus}</span>
                  </summary>
                  <div className="forge-fold-body px-gutter-md pb-gutter-md pt-gutter-xs border-t border-outline-variant flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-xs">
                      <span className="font-code text-code-sm text-outline">{blueprint.filePlan.length} files · {blueprint.dbSchema.length} tables</span>
                      <div role="tablist" aria-label="Plan view" className="inline-flex p-0.5 rounded bg-surface-container-lowest border border-outline-variant gap-0.5">
                        <button
                          role="tab"
                          type="button"
                          aria-selected={planView === 'list'}
                          onClick={() => setPlanView('list')}
                          className={`px-2 py-0.5 rounded-sm font-label text-label-sm cursor-pointer ${
                            planView === 'list' ? 'bg-surface-container-high text-primary' : 'text-outline hover:text-on-surface'
                          }`}
                        >
                          List
                        </button>
                        <button
                          role="tab"
                          type="button"
                          aria-selected={planView === 'kanban'}
                          onClick={() => setPlanView('kanban')}
                          className={`px-2 py-0.5 rounded-sm font-label text-label-sm cursor-pointer ${
                            planView === 'kanban' ? 'bg-surface-container-high text-primary' : 'text-outline hover:text-on-surface'
                          }`}
                        >
                          Kanban
                        </button>
                      </div>
                    </div>

                    <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                      {presetMeta ? presetMeta.workspaceArch : blueprint.architecture}
                    </p>

                    {planDecision && (
                      <div className="p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant flex flex-col gap-gutter-xs">
                        <div className="flex items-center justify-between font-code text-code-sm">
                          <span className="text-primary">{planDecision.intent.domainTitle}</span>
                          <span className="text-secondary tabular-nums">{planDecision.totalScore}pts</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {planDecision.chosen.map((c) => (
                            <span
                              key={c.id}
                              title={c.reason}
                              className="px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface"
                            >
                              {c.id}
                            </span>
                          ))}
                        </div>
                        {planDecision.learnedRecipeMatch && (
                          <span className="font-code text-code-sm text-primary truncate">
                            Learned: {planDecision.learnedRecipeMatch.id} ({planDecision.learnedRecipeMatch.score}pts)
                          </span>
                        )}
                        {planDecision.corpusMatches?.[0] && (
                          <span className="font-code text-code-sm text-tertiary truncate">
                            Corpus: {planDecision.corpusMatches[0].title}
                          </span>
                        )}
                      </div>
                    )}

                    {planView === 'list' ? (
                      <div className="flex flex-col gap-1">
                        {planTasks.map((task, idx) => (
                          <div key={task.id} className="flex items-center justify-between gap-1 font-code text-code-sm">
                            {editingTaskId === task.id ? (
                              <input
                                type="text"
                                value={editingTaskText}
                                autoFocus
                                onChange={(e) => setEditingTaskText(e.target.value)}
                                onBlur={() => {
                                  if (editingTaskText.trim()) onUpdateTask(task.id, { label: editingTaskText.trim() });
                                  setEditingTaskId(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    if (editingTaskText.trim()) onUpdateTask(task.id, { label: editingTaskText.trim() });
                                    setEditingTaskId(null);
                                  }
                                  if (e.key === 'Escape') setEditingTaskId(null);
                                }}
                                className="flex-1 min-w-0 bg-surface-container-lowest border border-primary px-1.5 py-0.5 rounded-sm text-on-surface focus:outline-none"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTaskId(task.id);
                                  setEditingTaskText(task.label);
                                }}
                                className="flex-1 min-w-0 text-left truncate text-on-surface hover:text-primary cursor-pointer"
                              >
                                {task.label}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onUpdateTask(task.id, { status: cycleTaskStatus(task.status) })}
                              className={`px-1.5 py-0.5 rounded-sm border font-label text-label-sm shrink-0 cursor-pointer ${taskStatusClass(task.status)}`}
                            >
                              {task.status}
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => onMoveTask(task.id, 'up')}
                              aria-label="Move task up"
                              className="p-0.5 text-outline hover:text-on-surface disabled:opacity-30 cursor-pointer"
                            >
                              <Icon name="arrow_upward" className="text-body-sm" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === planTasks.length - 1}
                              onClick={() => onMoveTask(task.id, 'down')}
                              aria-label="Move task down"
                              className="p-0.5 text-outline hover:text-on-surface disabled:opacity-30 cursor-pointer"
                            >
                              <Icon name="arrow_downward" className="text-body-sm" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTask(task.id)}
                              aria-label="Delete task"
                              className="p-0.5 text-outline hover:text-error cursor-pointer"
                            >
                              <Icon name="close" className="text-body-sm" />
                            </button>
                          </div>
                        ))}
                        <div className="flex items-center gap-1 pt-1">
                          <input
                            type="text"
                            value={newTaskLabel}
                            onChange={(e) => setNewTaskLabel(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && newTaskLabel.trim()) {
                                onAddTask(newTaskLabel.trim());
                                setNewTaskLabel('');
                              }
                            }}
                            placeholder="Add task..."
                            className="flex-1 min-w-0 bg-surface-container-lowest border border-outline-variant rounded px-2 py-1 font-code text-code-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!newTaskLabel.trim()) return;
                              onAddTask(newTaskLabel.trim());
                              setNewTaskLabel('');
                            }}
                            className="px-2 py-1 rounded bg-surface-container-high border border-outline-variant text-on-surface hover:border-primary font-label text-label-sm cursor-pointer"
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5">
                        {(['Todo', 'Building', 'Verified', 'Blocked'] as const).map((col) => {
                          const items = planTasks.filter((t) => t.status === col);
                          return (
                            <div key={col} className="p-1.5 rounded bg-surface-container-lowest border border-outline-variant flex flex-col gap-1">
                              <span className="font-label text-label-sm text-outline">{col} ({items.length})</span>
                              {items.length === 0 ? (
                                <span className="font-code text-code-sm text-outline/60">—</span>
                              ) : (
                                items.map((item) => (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => onUpdateTask(item.id, { status: cycleTaskStatus(item.status) })}
                                    className="text-left px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline-variant hover:border-primary text-on-surface font-code text-code-sm truncate cursor-pointer"
                                  >
                                    {item.label}
                                  </button>
                                ))
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {planEditOpen && (
                      <div className="p-gutter-sm rounded bg-surface-container-lowest border border-primary/50 flex flex-col gap-1">
                        <label htmlFor="ws-edit-files" className="font-label text-label-sm text-outline">Files</label>
                        <input
                          id="ws-edit-files"
                          type="text"
                          value={editFiles}
                          onChange={(e) => setEditFiles(e.target.value)}
                          className="px-2 py-1 rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface focus:border-primary focus:outline-none"
                        />
                        <label htmlFor="ws-edit-db" className="font-label text-label-sm text-outline">DB Schema</label>
                        <input
                          id="ws-edit-db"
                          type="text"
                          value={editDb}
                          onChange={(e) => setEditDb(e.target.value)}
                          className="px-2 py-1 rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface focus:border-primary focus:outline-none"
                        />
                        <label htmlFor="ws-edit-routes" className="font-label text-label-sm text-outline">Routes</label>
                        <input
                          id="ws-edit-routes"
                          type="text"
                          value={editRoutes}
                          onChange={(e) => setEditRoutes(e.target.value)}
                          className="px-2 py-1 rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface focus:border-primary focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onSaveBlueprint({ files: editFiles, db: editDb, routes: editRoutes });
                            setPlanEditOpen(false);
                            setBlueprintStatus('Plan Saved');
                          }}
                          className="mt-1 self-end px-gutter-sm py-1 rounded bg-tertiary text-on-tertiary font-label text-label-sm cursor-pointer"
                        >
                          Save Plan
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-gutter-xs pt-1">
                      <button
                        type="button"
                        onClick={() => void handleApproveAndBuild()}
                        disabled={isBuilding}
                        className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-primary-container text-white hover:bg-primary hover:text-on-primary forge-transition font-label text-label-sm whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        <Icon name="bolt" className="text-body-sm" />
                        <span>{isBuilding ? 'Streaming…' : lastBuildId ? `Rebuild · ${lastBuildId}` : 'Approve & Stream Build'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlanEditOpen((prev) => !prev)}
                        className="px-gutter-sm py-gutter-xs rounded bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary font-label text-label-sm cursor-pointer"
                      >
                        {planEditOpen ? 'Done' : 'Edit'}
                      </button>
                    </div>
                  </div>
                </details>

                {/* 429 Cooldown Banner */}
                {cooldown.active ? (
                  <div role="alert" className="p-gutter-sm rounded bg-error-container text-on-error-container border border-error flex flex-col gap-1 forge-enter">
                    <div className="flex items-center justify-between gap-gutter-xs">
                      <span className="font-label text-label-lg inline-flex items-center gap-1">
                        <Icon name="schedule" className="text-body-md" />
                        <span>429 Backoff x{Math.max(2, cooldown.attempt)}</span>
                      </span>
                      <span className="font-code text-code-sm tabular-nums">{cooldown.retryAfterSec}s</span>
                    </div>
                    <p className="font-code text-code-sm break-all">{cooldown.payload}</p>
                  </div>
                ) : (
                  <div className="p-gutter-sm rounded bg-surface-container border border-outline-variant flex items-center justify-between gap-gutter-xs">
                    <span className="font-label text-label-sm text-secondary inline-flex items-center gap-1">
                      <Icon name="schedule" className="text-body-sm" />
                      <span>429 Guard · Backoff x2</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void onTrigger429Demo()}
                      className="px-2 py-0.5 rounded-sm bg-secondary-container/40 border border-secondary/60 font-code text-code-sm text-secondary hover:bg-secondary-container cursor-pointer"
                    >
                      Test 429
                    </button>
                  </div>
                )}
              </div>

              {/* Left Drawer Composer */}
              <div className="shrink-0 p-gutter-sm border-t border-outline-variant bg-surface-container-low">
                <div className="p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant flex flex-col gap-gutter-sm">
                  <label htmlFor="prompt-input" className="sr-only">Prompt Forge</label>
                  <textarea
                    id="prompt-input"
                    rows={2}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSendLeftPrompt();
                      }
                    }}
                    placeholder="Ask for SaaS, ecommerce, booking, docs, dashboard, CLI..."
                    className="w-full bg-transparent border-0 p-0 font-body text-body-sm text-on-surface placeholder:text-outline focus:outline-none resize-none"
                  />
                  <div className="flex items-center justify-between gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={onOpenModal}
                        aria-label="Attach dataset or connector"
                        className="p-gutter-xs rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary cursor-pointer"
                      >
                        <Icon name="attach_file" className="text-body-md" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeterministicMode((prev) => !prev)}
                        aria-pressed={deterministicMode}
                        className={`inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full font-label text-label-sm cursor-pointer forge-transition ${
                          deterministicMode ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-outline'
                        }`}
                      >
                        <span>Deterministic</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSendLeftPrompt()}
                      className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded bg-primary text-on-primary hover:bg-primary-container hover:text-white forge-transition font-label text-label-sm cursor-pointer"
                    >
                      <span>Plan</span>
                      <Icon name="arrow_upward" className="text-body-sm" />
                    </button>
                  </div>
                </div>
              </div>
            </aside>
          )}

          {/* ZONE 2: Preview-First Main Stage + Foldable Accordions */}
          <section aria-label="Preview and Foldable IDE Stage" className="min-w-0 min-h-0 overflow-y-auto bg-surface p-gutter-lg flex flex-col gap-gutter-md">
            {/* Preview Header & Preset Bar */}
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm forge-enter">
              <div className="flex flex-wrap items-center gap-gutter-xs">
                <h1 className="font-headline text-headline-md text-on-surface mr-2">Live Preview</h1>
                {(['motion', 'security', 'seo'] as PresetId[]).map((pid) => {
                  const p = PORTFOLIO_PRESETS[pid];
                  const active = activePreset === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => onLoadPreset(pid)}
                      className={`px-gutter-sm py-1 rounded border font-label text-label-sm whitespace-nowrap cursor-pointer forge-transition ${
                        active
                          ? 'bg-primary-container/25 text-primary border-primary'
                          : 'bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface hover:border-primary/60'
                      }`}
                    >
                      {p.title.replace(' Portfolio', '').replace(' Studio', '')}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  aria-label="Desktop viewport"
                  className={`p-1.5 rounded border cursor-pointer forge-transition ${
                    viewport === 'desktop' ? 'bg-surface-container-high text-primary border-primary/60' : 'bg-surface-container text-outline border-outline-variant'
                  }`}
                >
                  <Icon name="desktop_windows" className="text-body-sm" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  aria-label="Mobile viewport"
                  className={`p-1.5 rounded border cursor-pointer forge-transition ${
                    viewport === 'mobile' ? 'bg-surface-container-high text-primary border-primary/60' : 'bg-surface-container text-outline border-outline-variant'
                  }`}
                >
                  <Icon name="smartphone" className="text-body-sm" />
                </button>
                {onRebundlePreview && (
                  <button
                    type="button"
                    onClick={() => void onRebundlePreview()}
                    disabled={isBundling}
                    className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded bg-secondary-container/40 text-secondary border border-secondary/50 hover:bg-secondary-container/70 font-label text-label-sm cursor-pointer disabled:opacity-50"
                  >
                    <Icon name={isBundling ? 'progress_activity' : 'play_arrow'} className={`text-body-sm ${isBundling ? 'animate-spin' : ''}`} />
                    <span>{isBundling ? 'Bundling…' : 'Re-bundle'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPreviewKey((k) => k + 1);
                    onLogConsole('preview', 'Refreshed sandboxed preview iframe', 'tertiary');
                  }}
                  aria-label="Refresh preview"
                  className="p-1.5 rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary cursor-pointer"
                >
                  <Icon name="refresh" className="text-body-sm" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadZip()}
                  className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary font-label text-label-sm cursor-pointer"
                >
                  <Icon name="download" className="text-body-sm text-primary" />
                  <span>ZIP</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportBundle}
                  className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded bg-surface-container text-on-surface-variant border border-outline-variant hover:text-on-surface font-label text-label-sm cursor-pointer"
                >
                  <Icon name="ios_share" className="text-body-sm" />
                  <span>JSON</span>
                </button>
              </div>
            </div>

            {bundleError && (
              <div role="alert" className="px-gutter-md py-gutter-sm rounded-lg bg-error-container/50 border border-error text-on-error-container font-code text-code-sm break-words">
                Preview bundle error: {bundleError}
              </div>
            )}

            {/* Preview Frame */}
            <div className="w-full flex justify-center forge-enter">
              <div
                className={`rounded-lg bg-surface-container border overflow-hidden flex flex-col forge-transition ${
                  viewport === 'mobile' ? 'w-[390px]' : 'w-full'
                } ${streamState.active ? 'border-primary/70' : 'border-outline-variant'}`}
              >
                <div className={`px-gutter-md py-gutter-xs bg-surface-container-high border-b border-outline-variant flex items-center justify-between gap-gutter-sm ${streamState.active ? 'forge-shimmer' : ''}`}>
                  <span className="font-code text-code-sm text-on-surface-variant truncate">
                    {presetMeta ? presetMeta.url : `http://localhost:3000/${buildResult?.domain || ''}`}
                  </span>
                  <span className={`font-code text-code-sm tabular-nums whitespace-nowrap ${streamState.active ? 'text-secondary' : 'text-tertiary'}`}>
                    {streamState.active ? 'STREAMING…' : '200 OK'}
                  </span>
                </div>
                <iframe
                  key={`${activePreset}-${previewKey}-${previewRefreshKey}`}
                  title="Forge sandboxed live preview"
                  sandbox="allow-scripts"
                  srcDoc={previewHtmlOverride || buildPreviewSrcDoc(activePreset)}
                  className="w-full h-[360px] border-0 bg-surface-container-lowest"
                />
              </div>
            </div>

            {/* Build Result Manifest Card */}
            {buildResult && (
              <article
                aria-label="Build Result Manifest"
                className="p-gutter-md rounded-lg bg-surface-container border border-tertiary/50 flex flex-col gap-gutter-sm forge-enter"
              >
                <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs min-w-0">
                    <Icon name="check_circle" className="text-title-md text-tertiary shrink-0" />
                    <h2 className="font-headline text-title-md text-on-surface truncate">
                      Build Result · {buildResult.domainTitle}
                    </h2>
                    <span className="font-code text-code-sm text-outline">
                      {buildResult.bundleId} · {buildResult.sizeKb} KB
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    <span className="px-gutter-sm py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container font-code text-code-sm whitespace-nowrap">
                      {buildResult.qaStatus}
                    </span>
                    {onSaveAsRecipe && (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await onSaveAsRecipe();
                          if (ok) {
                            setRecipeSavedFor(buildResult.bundleId);
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-gutter-sm py-1 rounded border forge-transition font-label text-label-sm whitespace-nowrap cursor-pointer ${
                          recipeSavedFor === buildResult.bundleId
                            ? 'bg-tertiary-container text-on-tertiary-container border-tertiary/50'
                            : 'bg-surface-container-high text-secondary border-outline-variant hover:border-secondary'
                        }`}
                      >
                        <Icon
                          name={recipeSavedFor === buildResult.bundleId ? 'bookmark_added' : 'bookmark_add'}
                          className="text-body-sm"
                        />
                        <span>{recipeSavedFor === buildResult.bundleId ? 'Saved' : 'Save as Recipe'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewKey((k) => k + 1);
                        onLoadEntryInPreview();
                      }}
                      className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded bg-primary text-on-primary hover:bg-primary-container hover:text-white forge-transition font-label text-label-sm whitespace-nowrap cursor-pointer"
                    >
                      <Icon name="visibility" className="text-body-sm" />
                      <span>Load Entry in Preview</span>
                    </button>
                  </div>
                </header>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm font-code text-code-sm">
                  <div className="p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant">
                    <span className="text-outline block">Files</span>
                    <span className="text-primary text-title-md tabular-nums">{buildResult.fileCount}</span>
                  </div>
                  <div className="p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant">
                    <span className="text-outline block">SQL Tables</span>
                    <span className="text-secondary text-title-md tabular-nums">{buildResult.sqlTables.length}</span>
                  </div>
                  <div className="p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant">
                    <span className="text-outline block">SQL Rows</span>
                    <span className="text-tertiary text-title-md tabular-nums">{buildResult.sqlRows}</span>
                  </div>
                  <div className="p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant">
                    <span className="text-outline block">Stack v2 Refs</span>
                    <span className="text-on-surface text-title-md tabular-nums">{buildResult.stackV2Refs?.length ?? 0}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {buildResult.chosenComponents.map((comp) => (
                    <span
                      key={comp.id}
                      title={comp.reason}
                      className="px-gutter-xs py-0.5 rounded-sm bg-surface-container-lowest border border-outline-variant font-code text-code-sm text-secondary"
                    >
                      {comp.id}
                    </span>
                  ))}
                  {buildResult.corpusMatchTitle && (
                    <span className="font-code text-code-sm text-tertiary pl-1">
                      · Corpus: {buildResult.corpusMatchTitle}
                    </span>
                  )}
                </div>
                <p className="font-code text-code-sm text-on-surface-variant break-words">
                  Routes: {buildResult.routes.join(' · ')}
                </p>
              </article>
            )}

            {/* Foldable Accordions Stack */}
            <div className="flex flex-col gap-gutter-sm pb-gutter-lg">
              {/* 0. Design Studio & System Map */}
              <details open={Boolean(activeDesign)} className="forge-details rounded-lg bg-surface-container-low border border-outline-variant overflow-hidden">
                <summary className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm select-none hover:bg-surface-container forge-transition">
                  <span className="inline-flex items-center gap-gutter-xs font-headline text-title-md text-on-surface">
                    <Icon name="chevron_right" className="text-body-md text-secondary forge-chevron" />
                    <Icon name="palette" className="text-body-md text-secondary" />
                    <span>Design Studio &amp; System Map</span>
                  </span>
                  <span className="font-code text-code-sm text-outline">
                    {activeDesign
                      ? `${activeDesign.screens.length} screens · ${activeDesign.architectureNodes.length} nodes`
                      : aiStatus?.configured
                      ? 'AI ready'
                      : 'Needs GEMINI_API_KEY'}
                  </span>
                </summary>
                <div className="forge-fold-body border-t border-outline-variant p-gutter-md">
                  {activeDesign && onBuildFromDesign ? (
                    <DesignStudioPanel
                      design={activeDesign}
                      isBuilding={isBuilding}
                      onUpdateDesign={onUpdateDesign}
                      onBuildFromDesign={onBuildFromDesign}
                      onRegenerate={
                        onGenerateDesign
                          ? () => void onGenerateDesign(activeDesign.prompt, activeDesign.mood)
                          : undefined
                      }
                    />
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <p className="font-body text-body-sm text-on-surface-variant">
                        Generate an interactive system architecture map, editable color/typography tokens, and multi-screen UI mockups before building.
                      </p>
                      {onGenerateDesign && (
                        <button
                          type="button"
                          disabled={isDesigning}
                          onClick={() =>
                            void onGenerateDesign(
                              buildResult?.domainTitle || blueprint.architecture || 'Modern SaaS workspace app',
                              'Precision Dark'
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded bg-secondary-container/60 border border-secondary/60 text-secondary hover:bg-secondary-container font-label text-label-sm cursor-pointer disabled:opacity-50"
                        >
                          <Icon name={isDesigning ? 'progress_activity' : 'auto_awesome'} className={`text-body-sm ${isDesigning ? 'animate-spin' : ''}`} />
                          <span>{isDesigning ? 'Designing…' : 'Generate Design'}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </details>

              {/* 1. Code & File Tree */}
              <details open className="forge-details rounded-lg bg-surface-container-low border border-outline-variant overflow-hidden">
                <summary className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm select-none hover:bg-surface-container forge-transition">
                  <span className="inline-flex items-center gap-gutter-xs font-headline text-title-md text-on-surface">
                    <Icon name="chevron_right" className="text-body-md text-primary forge-chevron" />
                    <Icon name="code" className="text-body-md text-primary" />
                    <span>Code &amp; File Tree</span>
                  </span>
                  <span className="font-code text-code-sm text-outline tabular-nums">
                    {files.length} files · {currentFile?.path}
                  </span>
                </summary>
                <div className="forge-fold-body border-t border-outline-variant grid grid-cols-[190px_minmax(0,1fr)] min-h-[290px] max-h-[420px]">
                  <aside className="bg-surface-container-low border-r border-outline-variant p-gutter-sm overflow-y-auto flex flex-col gap-1">
                    {files.map((file) => {
                      const active = file.path === selectedFile;
                      const badgeColor =
                        file.langColor === 'primary'
                          ? 'text-primary'
                          : file.langColor === 'secondary'
                          ? 'text-secondary'
                          : file.langColor === 'tertiary'
                          ? 'text-tertiary'
                          : 'text-outline';
                      return (
                        <button
                          key={file.path}
                          type="button"
                          onClick={() => handleOpenFile(file.path)}
                          className={`w-full text-left px-gutter-xs py-1 rounded font-code text-code-sm flex items-center justify-between gap-1 cursor-pointer forge-transition ${
                            active
                              ? 'bg-surface-container-high text-on-surface border border-primary/40'
                              : 'text-outline hover:text-on-surface hover:bg-surface-container border border-transparent'
                          }`}
                        >
                          <span className="truncate">{file.name}</span>
                          <span className={`${badgeColor} shrink-0`}>{file.langBadge}</span>
                        </button>
                      );
                    })}
                  </aside>
                  <div className="min-w-0 flex flex-col bg-surface-container-lowest overflow-hidden">
                    <div role="tablist" aria-label="Open files" className="shrink-0 flex items-center overflow-x-auto bg-surface-container-low border-b border-outline-variant">
                      {openTabs.map((tabPath) => {
                        const active = tabPath === selectedFile;
                        const label = tabPath.split('/').pop() || tabPath;
                        const isStreamingTab = streamState.active && streamState.activeFile === tabPath;
                        return (
                          <button
                            key={tabPath}
                            role="tab"
                            type="button"
                            aria-selected={active}
                            onClick={() => handleOpenFile(tabPath)}
                            className={`inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs border-b-2 font-code text-code-sm whitespace-nowrap cursor-pointer ${
                              active
                                ? isStreamingTab
                                  ? 'border-secondary bg-surface-container-lowest text-secondary'
                                  : 'border-primary bg-surface-container-lowest text-on-surface'
                                : 'border-transparent text-outline hover:text-on-surface'
                            }`}
                          >
                            <span>{label}</span>
                            {isStreamingTab && <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex-1 min-h-0 flex overflow-auto font-code text-code-md">
                      <div aria-hidden="true" className="shrink-0 select-none py-gutter-sm pl-gutter-md pr-gutter-sm text-right text-outline/60 tabular-nums flex flex-col">
                        {currentFile.content.split('\n').map((_, idx) => (
                          <span key={idx} className="leading-[20px]">{idx + 1}</span>
                        ))}
                      </div>
                      <textarea
                        aria-label={`Edit ${currentFile.path}`}
                        value={currentFile.content}
                        onChange={(e) => onUpdateFileContent(currentFile.path, e.target.value)}
                        spellCheck={false}
                        className="flex-1 min-w-[260px] py-gutter-sm pr-gutter-md pl-1 bg-transparent border-0 text-on-surface font-code text-code-md leading-[20px] focus:outline-none resize-none whitespace-pre"
                      />
                    </div>
                  </div>
                </div>
              </details>

              {/* 2. Diff Viewer */}
              <details className="forge-details rounded-lg bg-surface-container-low border border-outline-variant overflow-hidden">
                <summary className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm select-none hover:bg-surface-container forge-transition">
                  <span className="inline-flex items-center gap-gutter-xs font-headline text-title-md text-on-surface">
                    <Icon name="chevron_right" className="text-body-md text-secondary forge-chevron" />
                    <Icon name="difference" className="text-body-md text-secondary" />
                    <span>Diff Review</span>
                  </span>
                  <span className={`font-code text-code-sm ${unresolvedDiffs > 0 ? 'text-secondary' : 'text-tertiary'}`}>
                    {unresolvedDiffs > 0 ? `${unresolvedDiffs} pending · ${diffPatch.filePath}` : 'Clean'}
                  </span>
                </summary>
                <div className="forge-fold-body border-t border-outline-variant bg-surface-container-lowest p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-code text-code-sm text-secondary truncate">{diffPatch.header}</span>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <button
                        type="button"
                        onClick={onAcceptDiff}
                        className="px-gutter-sm py-1 rounded bg-tertiary-container text-on-tertiary-container font-label text-label-sm cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={onRejectDiff}
                        className="px-gutter-sm py-1 rounded bg-error-container text-on-error-container font-label text-label-sm cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                  <div className="max-h-[220px] overflow-auto font-code text-code-sm flex flex-col gap-0.5">
                    {diffPatch.lines.map((line, i) => (
                      <div
                        key={i}
                        className={`px-2 py-0.5 rounded-sm whitespace-pre ${
                          line.type === 'del'
                            ? 'bg-error-container/35 text-error'
                            : line.type === 'add'
                            ? 'bg-tertiary-container/35 text-tertiary'
                            : 'text-outline'
                        }`}
                      >
                        {line.text}
                      </div>
                    ))}
                  </div>
                </div>
              </details>

              {/* 3. Datasets & Stack v2 Curated */}
              <details className="forge-details rounded-lg bg-surface-container-low border border-outline-variant overflow-hidden">
                <summary className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm select-none hover:bg-surface-container forge-transition">
                  <span className="inline-flex items-center gap-gutter-xs font-headline text-title-md text-on-surface">
                    <Icon name="chevron_right" className="text-body-md text-tertiary forge-chevron" />
                    <Icon name="database" className="text-body-md text-tertiary" />
                    <span>Datasets &amp; Stack v2 Curated</span>
                  </span>
                  <span className="font-code text-code-sm text-secondary">
                    CSV · JSONL · REGISTRY · {datasets.length} loaded
                  </span>
                </summary>
                <div className="forge-fold-body border-t border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <span className="px-gutter-sm py-0.5 rounded-full bg-tertiary-container/60 border border-tertiary/50 font-code text-code-sm text-tertiary">
                      Stack v2 Curated · 16 patterns · MIT / Apache-2.0 / BSD-3-Clause / ISC
                    </span>
                    <div className="flex items-center gap-gutter-xs">
                      {onExportRecipesJsonl && (
                        <button
                          type="button"
                          onClick={onExportRecipesJsonl}
                          className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded bg-surface-container-high text-secondary border border-outline-variant hover:border-secondary font-label text-label-sm cursor-pointer"
                        >
                          <Icon name="download" className="text-body-sm" />
                          <span>Export JSONL ({learnedRecipesCount})</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onOpenModal}
                        className="px-gutter-sm py-1 rounded bg-surface-container-high text-primary border border-outline-variant hover:border-primary font-label text-label-sm cursor-pointer"
                      >
                        Manage / Upload
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                    {datasets.map((ds) => (
                      <div key={ds.id} className="p-gutter-sm rounded bg-surface-container border border-outline-variant flex flex-col gap-0.5">
                        <div className="flex items-center justify-between gap-gutter-xs">
                          <span className="font-code text-code-sm text-on-surface truncate">{ds.name}</span>
                          <span className={`font-label text-label-sm ${ds.source === 'JSONL' ? 'text-secondary' : ds.source === 'CSV' ? 'text-primary' : 'text-tertiary'}`}>
                            {ds.source}
                          </span>
                        </div>
                        <span className="font-code text-code-sm text-outline tabular-nums">
                          {ds.rows.toLocaleString()} rows · {ds.summary}
                        </span>
                      </div>
                    ))}
                  </div>
                  {persistedBuilds.length > 0 && (
                    <div className="pt-2 border-t border-outline-variant/60 flex flex-col gap-1">
                      <span className="font-label text-label-sm text-outline">
                        Saved Build History ({persistedBuilds.length})
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-1 font-code text-code-sm">
                        {persistedBuilds.slice(0, 6).map((b) => (
                          <div key={b.id} className="px-2 py-1 rounded bg-surface-container-lowest border border-outline-variant/60 flex items-center justify-between gap-2">
                            <span className="truncate text-on-surface">{b.domainTitle}</span>
                            <span className="text-outline shrink-0">{b.source === 'ai' ? 'AI' : 'Template'} · {b.fileCount}f</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </details>

              {/* 4. Connectors, Database & QA Accordion Row */}
              <details className="forge-details rounded-lg bg-surface-container-low border border-outline-variant overflow-hidden">
                <summary className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm select-none hover:bg-surface-container forge-transition">
                  <span className="inline-flex items-center gap-gutter-xs font-headline text-title-md text-on-surface">
                    <Icon name="chevron_right" className="text-body-md text-tertiary forge-chevron" />
                    <Icon name="verified_user" className="text-body-md text-tertiary" />
                    <span>Connectors, Database &amp; QA</span>
                  </span>
                  <span className="font-code text-code-sm text-tertiary tabular-nums">
                    {connectors.length} masked · {passCount}/{qaChecks.length} QA PASS
                  </span>
                </summary>
                <div className="forge-fold-body border-t border-outline-variant p-gutter-md grid grid-cols-1 xl:grid-cols-2 gap-gutter-md">
                  {/* Masked Connectors */}
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm text-primary uppercase">Masked Connectors</span>
                      <button
                        type="button"
                        onClick={() => setRotateOpen((prev) => !prev)}
                        className="px-2 py-0.5 rounded bg-surface-container-high border border-outline-variant hover:border-primary font-label text-label-sm text-primary cursor-pointer"
                      >
                        Add / Rotate Secret
                      </button>
                    </div>
                    {rotateOpen && (
                      <div className="p-gutter-sm rounded bg-surface-container-lowest border border-primary/50 flex flex-col gap-1.5">
                        <input
                          type="text"
                          value={envKeyName}
                          onChange={(e) => setEnvKeyName(e.target.value)}
                          className="px-2 py-1 rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface focus:border-primary focus:outline-none"
                        />
                        <input
                          type="password"
                          value={envRawValue}
                          onChange={(e) => setEnvRawValue(e.target.value)}
                          placeholder="Raw secret (masked server-side)"
                          className="px-2 py-1 rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-code text-code-sm text-outline truncate">{rotatePreview}</span>
                          <button
                            type="button"
                            onClick={() => void handleSaveInlineSecret()}
                            className="px-2 py-1 rounded bg-primary text-on-primary font-label text-label-sm cursor-pointer"
                          >
                            Save &amp; Test
                          </button>
                        </div>
                      </div>
                    )}
                    {connectors.map((c) => (
                      <div key={c.id} className="p-gutter-sm rounded bg-surface-container border border-outline-variant flex items-center justify-between gap-gutter-xs">
                        <div className="min-w-0">
                          <div className="font-title text-title-sm text-on-surface truncate">{c.name}</div>
                          <div className="font-code text-code-sm text-outline truncate">{c.detailLine}</div>
                        </div>
                        <span className={`font-label text-label-sm shrink-0 ${c.status.includes('Masked') ? 'text-secondary' : 'text-tertiary'}`}>
                          {c.status}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* SQL & QA */}
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-secondary uppercase">SQL Runner · postgres://***</span>
                      <div className="flex gap-1">
                        {(['builds', 'connectors', 'eval_runs'] as const).map((tbl) => (
                          <button
                            key={tbl}
                            type="button"
                            onClick={() => handleSelectDbTable(tbl)}
                            className={`px-2 py-0.5 rounded border font-code text-code-sm cursor-pointer ${
                              activeDbTable === tbl ? 'border-primary text-primary bg-surface-container-high' : 'border-outline-variant text-outline bg-surface-container'
                            }`}
                          >
                            {tbl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-gutter-xs">
                      <input
                        type="text"
                        value={sqlInput}
                        onChange={(e) => setSqlInput(e.target.value)}
                        className="flex-1 min-w-0 px-2 py-1 rounded bg-surface-container-lowest border border-outline-variant font-code text-code-sm text-on-surface focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void onRunSql(sqlInput)}
                        className="px-gutter-sm py-1 rounded bg-primary text-on-primary font-label text-label-sm cursor-pointer"
                      >
                        Run
                      </button>
                    </div>
                    <div className="rounded bg-surface-container-lowest border border-outline-variant overflow-hidden font-code text-code-sm tabular-nums max-h-[120px] overflow-y-auto">
                      {sqlResult.rows.slice(0, 4).map((row, idx) => (
                        <div key={idx} className="px-2 py-1 border-b border-outline-variant/60 flex items-center justify-between gap-2 text-on-surface">
                          {sqlResult.columns.map((col) => (
                            <span key={col} className="truncate">{String(row[col] ?? '')}</span>
                          ))}
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="font-code text-code-sm text-tertiary tabular-nums">QA: {passCount}/{qaChecks.length} PASS</span>
                      <button
                        type="button"
                        onClick={() => void handleRunAllQa()}
                        disabled={qaRunning}
                        className="px-gutter-sm py-1 rounded bg-tertiary-container text-on-tertiary-container font-label text-label-sm cursor-pointer disabled:opacity-60"
                      >
                        {qaRunning ? 'Running…' : 'Run All QA'}
                      </button>
                    </div>
                    <div className="flex flex-col gap-1 font-code text-code-sm">
                      {qaChecks.map((check) => (
                        <div key={check.id} className="px-2 py-1 rounded bg-surface-container border border-outline-variant flex items-center justify-between gap-2">
                          <span className="text-on-surface truncate">{check.label}</span>
                          <span
                            className={`px-1.5 rounded-sm font-label text-label-sm shrink-0 ${
                              check.status === 'PASS'
                                ? 'bg-tertiary-container text-on-tertiary-container'
                                : check.status === 'WARN' || check.status === 'RUNNING'
                                ? 'bg-secondary-container text-on-secondary-container'
                                : 'bg-error-container text-on-error-container'
                            }`}
                          >
                            {check.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </details>

              {/* 5. Logs, Network, Server & Terminal + Quick Playground */}
              <details className="forge-details rounded-lg bg-surface-container-low border border-outline-variant overflow-hidden">
                <summary className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm select-none hover:bg-surface-container forge-transition">
                  <span className="inline-flex items-center gap-gutter-xs font-headline text-title-md text-on-surface">
                    <Icon name="chevron_right" className="text-body-md text-primary forge-chevron" />
                    <Icon name="terminal" className="text-body-md text-primary" />
                    <span>Logs, Network, Server &amp; Terminal</span>
                  </span>
                  <span className="font-code text-code-sm text-outline tabular-nums">
                    {consoleLogs.length} console · {networkLogs.length} req
                  </span>
                </summary>
                <div className="forge-fold-body border-t border-outline-variant bg-surface-container-lowest p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div role="tablist" aria-label="Logs tabs" className="flex flex-wrap items-center gap-1">
                      {(
                        [
                          { id: 'console', label: 'Console' },
                          { id: 'network', label: 'Network / JSON' },
                          { id: 'server', label: 'Server / Run' },
                          { id: 'terminal', label: 'Terminal' },
                        ] as Array<{ id: DrawerTab; label: string }>
                      ).map((t) => (
                        <button
                          key={t.id}
                          role="tab"
                          type="button"
                          aria-selected={drawerTab === t.id}
                          onClick={() => setDrawerTab(t.id)}
                          className={`px-gutter-sm py-1 rounded font-label text-label-sm cursor-pointer ${
                            drawerTab === t.id ? 'bg-surface-container-high text-primary' : 'text-outline hover:text-on-surface'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRunMiniStream()}
                      disabled={pgRunning}
                      className="px-gutter-sm py-1 rounded bg-surface-container-high border border-outline-variant hover:border-primary font-code text-code-sm text-on-surface cursor-pointer"
                    >
                      {pgRunning ? 'Testing…' : 'Quick Stream Test'}
                    </button>
                  </div>

                  {drawerTab === 'console' && (
                    <div className="max-h-[160px] overflow-y-auto font-code text-code-sm flex flex-col gap-1">
                      {consoleLogs.map((log) => (
                        <div key={log.id} className="flex items-start gap-2">
                          <span className="text-outline tabular-nums shrink-0">{log.timestamp}</span>
                          <span
                            className={`shrink-0 ${
                              log.tone === 'tertiary'
                                ? 'text-tertiary'
                                : log.tone === 'secondary'
                                ? 'text-secondary'
                                : log.tone === 'error'
                                ? 'text-error'
                                : 'text-primary'
                            }`}
                          >
                            [{log.source}]
                          </span>
                          <span className="text-on-surface-variant break-words">{log.message}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {drawerTab === 'network' && (
                    <div className="max-h-[160px] overflow-y-auto font-code text-code-sm flex flex-col gap-1 tabular-nums">
                      {networkLogs.map((n) => (
                        <div key={n.id} className="flex items-center gap-2 border-b border-outline-variant/40 pb-0.5">
                          <span className="text-outline shrink-0">{n.method}</span>
                          <span className="text-on-surface truncate min-w-[110px]">{n.url}</span>
                          <span className={`shrink-0 ${n.status >= 500 ? 'text-error' : n.status >= 400 ? 'text-secondary' : 'text-tertiary'}`}>
                            {n.status}
                          </span>
                          <span className="text-outline shrink-0">{n.latencyMs}ms</span>
                          <span className="text-on-surface-variant truncate">{n.payloadPreview}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {drawerTab === 'server' && (
                    <div className="max-h-[160px] overflow-y-auto font-code text-code-sm flex flex-col gap-0.5">
                      {serverLogs.map((line) => (
                        <div
                          key={line.id}
                          className={
                            line.tone === 'error'
                              ? 'text-error'
                              : line.tone === 'secondary'
                              ? 'text-secondary'
                              : line.tone === 'tertiary'
                              ? 'text-tertiary'
                              : 'text-on-surface-variant'
                          }
                        >
                          {line.text}
                        </div>
                      ))}
                    </div>
                  )}

                  {drawerTab === 'terminal' && (
                    <div className="flex flex-col gap-1.5 font-code text-code-sm">
                      <div className="max-h-[120px] overflow-y-auto flex flex-col gap-1">
                        {terminalHistory.map((item) => (
                          <div key={item.id}>
                            <div className="text-primary">$ {item.cmd}</div>
                            {item.output && (
                              <div className={item.exitCode === 0 ? 'text-tertiary' : 'text-secondary'}>
                                {item.output}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      <form onSubmit={handleTerminalSubmit} className="flex items-center gap-2 border-t border-outline-variant pt-1">
                        <span className="text-primary">$</span>
                        <input
                          type="text"
                          value={termInput}
                          onChange={(e) => setTermInput(e.target.value)}
                          placeholder="help | ls | npm test | curl /api/health"
                          className="flex-1 bg-transparent border-0 text-on-surface placeholder:text-outline focus:outline-none"
                        />
                      </form>
                    </div>
                  )}

                  {pgOut !== 'Ready to stream from Forge Engine v1...' && (
                    <pre className="p-gutter-sm rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface-variant whitespace-pre-wrap break-words max-h-[100px] overflow-y-auto">
                      {pgOut}
                    </pre>
                  )}
                </div>
              </details>
            </div>
          </section>
        </main>
      </div>
    </>
  );
}
