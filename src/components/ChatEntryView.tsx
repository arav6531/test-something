import { useEffect, useState } from 'react';
import { Icon } from './Icon';
import { DesignStudioPanel } from './DesignStudioPanel';
import { PORTFOLIO_PRESETS } from '../data/presets';
import type {
  AiStatus,
  Blueprint,
  BuildResultManifest,
  BuildStreamState,
  ChatMessage,
  DesignSpec,
  EngineId,
  PlanDecision,
  PlanTask,
  PresetId,
  PromptMode,
} from '../types/forge';

interface ChatEntryViewProps {
  engine: EngineId;
  onEngineChange: (engine: EngineId) => void;
  promptMode: PromptMode;
  onPromptModeChange: (mode: PromptMode) => void;
  aiStatus?: AiStatus | null;
  aiError?: string | null;
  onClearAiError?: () => void;
  activeDesign?: DesignSpec | null;
  isDesigning?: boolean;
  onGenerateDesign?: (prompt: string, stylePreset: string) => Promise<void>;
  onUpdateDesign?: (next: DesignSpec) => void;
  onBuildFromDesign?: (spec: DesignSpec) => Promise<void>;
  messages: ChatMessage[];
  blueprint: Blueprint;
  planDecision?: PlanDecision | null;
  buildResult?: BuildResultManifest | null;
  planTasks: PlanTask[];
  activePreset: PresetId | null;
  isPlanning: boolean;
  isBuilding?: boolean;
  streamState?: BuildStreamState;
  onNewChat: () => void;
  onSelectPreset: (presetId: PresetId) => void;
  onSendPrompt: (prompt: string, mode?: PromptMode) => Promise<void>;
  onSaveBlueprint: (patch: { files: string; db: string; routes: string }) => void;
  onAddTask: (label: string) => void;
  onUpdateTask: (id: string, patch: Partial<PlanTask>) => void;
  onDeleteTask: (id: string) => void;
  onMoveTask: (id: string, dir: 'up' | 'down') => void;
  onOpenIde: () => Promise<void>;
  onSaveAsRecipe?: () => Promise<boolean>;
  onLoadEntryInPreview?: () => void;
  onOpenWorkspace: () => void;
  onOpenModal: () => void;
  onOpenPlayground: () => void;
}

const STYLE_PRESETS = ['Precision Dark', 'Editorial Light', 'Minimal Utilitarian', 'Bold Commerce'];

const QUICK_PROMPTS = [
  { label: 'E-commerce store', prompt: 'Build an ecommerce storefront with product grid, cart, and checkout' },
  { label: 'SaaS with pricing', prompt: 'Build a SaaS app with monthly/annual pricing, auth, and billing webhooks' },
  { label: 'Booking app', prompt: 'Build a booking app with available time slots and reservation form' },
  { label: 'Analytics dashboard', prompt: 'Build an analytics dashboard with KPI cards, trend chart, and events table' },
  { label: 'Docs site', prompt: 'Build a documentation site with search and copyable code examples' },
  { label: 'Motion portfolio', prompt: 'Build a motion developer portfolio with featured projects and contact form' },
];

export function ChatEntryView({
  engine,
  onEngineChange,
  promptMode,
  onPromptModeChange,
  aiStatus,
  aiError,
  onClearAiError,
  activeDesign,
  isDesigning = false,
  onGenerateDesign,
  onUpdateDesign,
  onBuildFromDesign,
  messages,
  blueprint,
  planDecision,
  buildResult,
  planTasks,
  activePreset,
  isPlanning,
  isBuilding = false,
  streamState,
  onNewChat,
  onSelectPreset,
  onSendPrompt,
  onSaveBlueprint,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onMoveTask,
  onOpenIde,
  onSaveAsRecipe,
  onOpenWorkspace,
  onOpenModal,
  onOpenPlayground,
}: ChatEntryViewProps) {
  const [prompt, setPrompt] = useState('');
  const [stylePreset, setStylePreset] = useState(STYLE_PRESETS[0]);
  const [thinkingOpenMap, setThinkingOpenMap] = useState<Record<string, boolean>>({});
  const [editOpen, setEditOpen] = useState(false);
  const [editFiles, setEditFiles] = useState(() => blueprint.filePlan.map((f) => f.path).join(', '));
  const [editDb, setEditDb] = useState(() => blueprint.dbSchema.join(', '));
  const [editRoutes, setEditRoutes] = useState(() => blueprint.routeScope);
  const [savedNotice, setSavedNotice] = useState(false);
  const [recipeSavedFor, setRecipeSavedFor] = useState<string | null>(null);
  const [newTaskLabel, setNewTaskLabel] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskText, setEditingTaskText] = useState('');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    setEditFiles(blueprint.filePlan.map((f) => f.path).join(', '));
    setEditDb(blueprint.dbSchema.join(', '));
    setEditRoutes(blueprint.routeScope);
  }, [blueprint]);

  // Forge Engine chat/plan/design/output ONLY appears after user gives input (or picks a preset)
  const hasSession =
    messages.length > 0 ||
    activePreset !== null ||
    Boolean(buildResult) ||
    Boolean(activeDesign) ||
    Boolean(aiError) ||
    isDesigning ||
    Boolean(streamState?.active);

  const cycleTaskStatus = (status: PlanTask['status']): PlanTask['status'] => {
    const order: PlanTask['status'][] = ['Todo', 'Building', 'Verified', 'Blocked'];
    return order[(order.indexOf(status) + 1) % order.length];
  };

  const handleSubmit = async (customPrompt?: string) => {
    const trimmed = (customPrompt ?? prompt).trim();
    if (!trimmed || isPlanning || isBuilding || isDesigning) return;
    setPrompt('');
    if (promptMode === 'design' && onGenerateDesign) {
      await onGenerateDesign(trimmed, stylePreset);
      return;
    }
    await onSendPrompt(trimmed, promptMode);
  };

  const handleSaveEdit = () => {
    onSaveBlueprint({ files: editFiles, db: editDb, routes: editRoutes });
    setEditOpen(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const toggleThinking = (id: string) => {
    setThinkingOpenMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReset = () => {
    setPrompt('');
    setEditOpen(false);
    onNewChat();
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Calm, Sober Top Header */}
      <header className="sticky top-0 z-20 min-h-[52px] px-gutter-lg py-gutter-xs bg-surface/90 backdrop-blur-md border-b border-outline-variant/60 flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-md min-w-0">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-gutter-sm shrink-0 cursor-pointer"
          >
            <span className="w-7 h-7 rounded-md bg-primary text-on-primary flex items-center justify-center">
              <Icon name="deployed_code" className="text-title-md" />
            </span>
            <span className="font-headline text-title-md text-on-surface tracking-tight">Forge</span>
          </button>

          <label htmlFor="entry-model" className="sr-only">Engine</label>
          <select
            id="entry-model"
            value={engine}
            onChange={(e) => onEngineChange(e.target.value as EngineId)}
            className="hidden sm:block bg-surface-container border border-outline-variant/70 rounded-md px-gutter-sm py-1 font-label text-label-sm text-on-surface-variant hover:border-primary/60 focus:outline-none cursor-pointer forge-transition"
          >
            <option value="forge-v1">Forge Engine v1</option>
            <option value="rule-planner">Rule Planner</option>
          </select>
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded-md bg-surface-container text-on-surface border border-outline-variant/70 hover:border-primary forge-transition font-label text-label-sm whitespace-nowrap cursor-pointer"
          >
            <Icon name="add" className="text-body-sm text-primary" />
            <span>New Chat</span>
          </button>
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded-md bg-surface-container text-on-surface-variant border border-outline-variant/70 hover:text-on-surface hover:border-primary/60 forge-transition font-label text-label-sm whitespace-nowrap cursor-pointer"
          >
            <Icon name="code" className="text-body-sm" />
            <span className="hidden sm:inline">Workspace</span>
          </button>
          <button
            type="button"
            onClick={onOpenPlayground}
            className="hidden md:inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded-md bg-surface-container text-on-surface-variant border border-outline-variant/70 hover:text-on-surface hover:border-primary/60 forge-transition font-label text-label-sm whitespace-nowrap cursor-pointer"
          >
            <Icon name="science" className="text-body-sm" />
            <span>Playground</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 w-full mx-auto px-gutter-lg flex flex-col ${
          hasSession
            ? 'max-w-4xl py-gutter-xl gap-gutter-lg'
            : 'max-w-2xl justify-center py-16 gap-gutter-xl'
        }`}
      >
        {/* Clean Empty Hero (Shown until user gives input) */}
        {!hasSession && (
          <section className="forge-enter text-center flex flex-col items-center gap-gutter-sm">
            <h1 className="font-headline text-[32px] leading-[38px] tracking-tight font-semibold text-on-surface">
              What would you like to build?
            </h1>
            <p className="font-body text-body-md text-on-surface-variant max-w-md">
              Switch between <span className="text-on-surface font-medium">Design</span>, <span className="text-on-surface font-medium">Plan</span>, and <span className="text-on-surface font-medium">Build</span> to map systems, draft UI screens, and generate runnable apps.
            </p>
            {aiStatus && !aiStatus.configured && (
              <p className="font-code text-code-sm text-secondary px-3 py-1.5 rounded-md bg-secondary-container/25 border border-secondary/40">
                Add <span className="text-on-surface">GEMINI_API_KEY</span> in Settings &gt; Secrets to enable live AI Design Studio &amp; custom React builds.
              </p>
            )}
          </section>
        )}

        {/* Active Conversation & Live Result (Hidden until user submits input) */}
        {hasSession && (
          <>
            {/* Conversation Messages */}
            {messages.length > 0 && (
              <section aria-label="Conversation" className="flex flex-col gap-gutter-md">
                {messages.map((msg) => {
                  if (msg.role === 'user') {
                    return (
                      <div
                        key={msg.id}
                        className="forge-enter self-end max-w-xl px-gutter-md py-gutter-sm rounded-lg bg-surface-container-high border border-outline-variant/70 flex flex-col gap-1"
                      >
                        <p className="font-body text-body-md text-on-surface text-pretty">{msg.text}</p>
                      </div>
                    );
                  }

                  const expanded = Boolean(thinkingOpenMap[msg.id]);
                  return (
                    <div
                      key={msg.id}
                      className="forge-enter flex flex-col gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg bg-surface-container-low border border-outline-variant/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm text-primary inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                          <span>Forge Engine</span>
                        </span>
                        <span className="font-code text-code-sm text-outline tabular-nums">{msg.timestamp}</span>
                      </div>

                      {msg.thinking && (
                        <div>
                          <button
                            type="button"
                            onClick={() => toggleThinking(msg.id)}
                            className="inline-flex items-center gap-1 text-outline hover:text-on-surface font-code text-code-sm cursor-pointer forge-transition"
                          >
                            <Icon name={expanded ? 'expand_less' : 'expand_more'} className="text-body-sm" />
                            <span>Thought for {msg.thinking.durationSec} ({msg.thinking.steps.length} steps)</span>
                          </button>
                          {expanded && (
                            <div className="mt-2 pl-3 border-l border-outline-variant font-code text-code-sm text-on-surface-variant flex flex-col gap-1 forge-enter">
                              {msg.thinking.steps.map((step, i) => (
                                <p key={i}>{step}</p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <p className="font-body text-body-md text-on-surface text-pretty">{msg.text}</p>
                    </div>
                  );
                })}
              </section>
            )}

            {/* Honest AI Error Banner */}
            {aiError && (
              <section
                role="alert"
                className="forge-enter p-gutter-md rounded-lg bg-error-container/50 border border-error text-on-error-container flex items-start justify-between gap-gutter-sm"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <Icon name="error" className="text-title-md text-error shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-label text-label-lg text-error">Generation Unavailable</span>
                    <p className="font-body text-body-sm text-on-surface break-words">{aiError}</p>
                  </div>
                </div>
                {onClearAiError && (
                  <button
                    type="button"
                    onClick={onClearAiError}
                    aria-label="Dismiss message"
                    className="p-1 text-outline hover:text-on-surface cursor-pointer shrink-0"
                  >
                    <Icon name="close" className="text-body-sm" />
                  </button>
                )}
              </section>
            )}

            {/* Designing Shimmer Card */}
            {isDesigning && (
              <section
                aria-label="Generating design studio"
                className="forge-enter forge-shimmer p-gutter-md rounded-lg bg-surface-container border border-secondary/50 flex items-center gap-gutter-sm"
              >
                <Icon name="progress_activity" className="text-title-md text-secondary animate-spin shrink-0" />
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-lg text-on-surface">
                    Designing system map, palette &amp; UI screens…
                  </span>
                  <span className="font-code text-code-sm text-outline">
                    Style preset: {stylePreset}
                  </span>
                </div>
              </section>
            )}

            {/* Inline Stitch-Style Design Studio Panel */}
            {activeDesign && !isDesigning && onBuildFromDesign && (
              <DesignStudioPanel
                design={activeDesign}
                isBuilding={isBuilding}
                onUpdateDesign={onUpdateDesign}
                onBuildFromDesign={onBuildFromDesign}
                onRegenerate={
                  onGenerateDesign
                    ? () => void onGenerateDesign(activeDesign.prompt, activeDesign.mood || stylePreset)
                    : undefined
                }
              />
            )}

            {/* Shimmer Progress Strip While Streaming */}
            {streamState && streamState.active && (
              <section
                aria-label="Building preview"
                className="forge-enter forge-shimmer p-gutter-md rounded-lg bg-surface-container border border-primary/50 flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="inline-flex items-center gap-2 font-body text-body-sm text-on-surface">
                    <Icon name="progress_activity" className="text-body-md text-primary animate-spin" />
                    <span>Building your app…</span>
                  </span>
                  {streamState.activeFile && (
                    <span className="font-code text-code-sm text-secondary truncate max-w-[240px]">
                      {streamState.activeFile}
                    </span>
                  )}
                </div>
                <div className="h-1 rounded-full bg-surface-container-highest overflow-hidden">
                  <div
                    className="h-full bg-primary forge-transition rounded-full"
                    style={{
                      width: `${Math.min(95, Math.max(15, (streamState.completedFiles.length + 1) * 14))}%`,
                    }}
                  />
                </div>
              </section>
            )}

            {/* BIG LIVE INTERACTIVE RESULT PREVIEW */}
            {buildResult && !streamState?.active && (
              <section
                aria-label="Live Built Result"
                className="forge-enter rounded-xl bg-surface-container-low border border-outline-variant overflow-hidden flex flex-col"
              >
                <div className="px-gutter-md py-gutter-sm bg-surface-container border-b border-outline-variant/70 flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <span className="w-2 h-2 rounded-full bg-tertiary shrink-0" />
                    <h2 className="font-headline text-title-md text-on-surface truncate">
                      {buildResult.domainTitle}
                    </h2>
                    <span className="hidden sm:inline font-code text-code-sm text-outline">
                      {buildResult.fileCount} files · {buildResult.sqlTables.length} tables
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('desktop')}
                      aria-label="Desktop preview"
                      className={`p-1 rounded border cursor-pointer forge-transition ${
                        previewViewport === 'desktop'
                          ? 'bg-surface-container-high text-primary border-primary/50'
                          : 'bg-surface-container-lowest text-outline border-outline-variant'
                      }`}
                    >
                      <Icon name="desktop_windows" className="text-body-sm" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewViewport('mobile')}
                      aria-label="Mobile preview"
                      className={`p-1 rounded border cursor-pointer forge-transition ${
                        previewViewport === 'mobile'
                          ? 'bg-surface-container-high text-primary border-primary/50'
                          : 'bg-surface-container-lowest text-outline border-outline-variant'
                      }`}
                    >
                      <Icon name="smartphone" className="text-body-sm" />
                    </button>
                    {onSaveAsRecipe && (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await onSaveAsRecipe();
                          if (ok) setRecipeSavedFor(buildResult.bundleId);
                        }}
                        className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-md bg-tertiary-container/60 text-tertiary border border-tertiary/50 hover:bg-tertiary-container forge-transition font-label text-label-sm cursor-pointer whitespace-nowrap"
                      >
                        <Icon name={recipeSavedFor === buildResult.bundleId ? 'check' : 'bookmark_add'} className="text-body-sm" />
                        <span>{recipeSavedFor === buildResult.bundleId ? 'Saved' : 'Save as Recipe'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onOpenWorkspace}
                      className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary forge-transition font-label text-label-sm cursor-pointer"
                    >
                      <Icon name="code" className="text-body-sm text-primary" />
                      <span>Open Code</span>
                    </button>
                  </div>
                </div>
                <div className="w-full flex justify-center bg-surface-container-lowest">
                  <iframe
                    key={buildResult.bundleId}
                    title={`${buildResult.domainTitle} live app preview`}
                    sandbox="allow-scripts"
                    srcDoc={buildResult.entryHtml}
                    className={`h-[440px] border-0 bg-surface-container-lowest forge-transition ${
                      previewViewport === 'mobile' ? 'w-[390px] border-x border-outline-variant' : 'w-full'
                    }`}
                  />
                </div>
              </section>
            )}

            {/* Collapsible Plan & Architecture Card (Always open in Plan mode, neatly foldable after Build) */}
            <details
              open={promptMode === 'plan' || !buildResult}
              className="forge-details forge-enter rounded-xl bg-surface-container-low border border-outline-variant/80 overflow-hidden"
            >
              <summary className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm select-none hover:bg-surface-container forge-transition">
                <span className="inline-flex items-center gap-gutter-xs font-headline text-title-md text-on-surface">
                  <Icon name="chevron_right" className="text-body-md text-primary forge-chevron" />
                  <span>Execution Plan</span>
                  <span className="font-code text-code-sm text-outline ml-1">
                    {blueprint.filePlan.length} files · {planTasks.length} tasks
                  </span>
                </span>
                <span className="font-code text-code-sm text-tertiary">
                  {savedNotice ? 'Saved' : buildResult ? 'Built' : 'Ready'}
                </span>
              </summary>

              <div className="forge-fold-body p-gutter-md border-t border-outline-variant/70 flex flex-col gap-gutter-md">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                  <div className="p-gutter-sm rounded-lg bg-surface-container border border-outline-variant/60 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-primary">Architecture</span>
                    <p className="font-body text-body-sm text-on-surface-variant">{blueprint.architecture}</p>
                  </div>
                  <div className="p-gutter-sm rounded-lg bg-surface-container border border-outline-variant/60 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-secondary">Routes</span>
                    <p className="font-code text-code-sm text-on-surface break-words">{blueprint.routeScope}</p>
                  </div>
                  <div className="p-gutter-sm rounded-lg bg-surface-container border border-outline-variant/60 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-tertiary">Files ({blueprint.filePlan.length})</span>
                    <ul className="font-code text-code-sm text-on-surface-variant flex flex-col gap-0.5">
                      {blueprint.filePlan.slice(0, 8).map((f) => (
                        <li key={f.path} className="flex justify-between gap-2">
                          <span className="truncate">{f.path}</span>
                          <span className="text-outline tabular-nums">{f.delta}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-gutter-sm rounded-lg bg-surface-container border border-outline-variant/60 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-outline">Database Schema</span>
                    <ul className="font-code text-code-sm text-on-surface-variant flex flex-col gap-0.5">
                      {blueprint.dbSchema.slice(0, 6).map((row) => (
                        <li key={row} className="truncate">{row}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Compact Decision Brain Summary */}
                {planDecision && (
                  <div className="flex flex-wrap items-center gap-1.5 text-code-sm font-code">
                    <span className="text-outline">Components:</span>
                    {planDecision.chosen.map((c) => (
                      <span
                        key={c.id}
                        title={c.reason}
                        className="px-2 py-0.5 rounded bg-surface-container border border-outline-variant/70 text-on-surface"
                      >
                        {c.id}
                      </span>
                    ))}
                  </div>
                )}

                {/* Editable Plan Tasks */}
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-outline">Tasks</span>
                  {planTasks.map((task, idx) => (
                    <div key={task.id} className="flex items-center justify-between gap-2 px-gutter-sm py-1.5 rounded-md bg-surface-container border border-outline-variant/60">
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
                          className="flex-1 min-w-0 bg-surface-container-lowest border border-primary px-2 py-0.5 rounded font-code text-code-sm text-on-surface focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTaskId(task.id);
                            setEditingTaskText(task.label);
                          }}
                          className="flex-1 min-w-0 text-left truncate font-body text-body-sm text-on-surface hover:text-primary cursor-pointer"
                        >
                          {task.label}
                        </button>
                      )}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateTask(task.id, { status: cycleTaskStatus(task.status) })}
                          className="px-2 py-0.5 rounded bg-surface-container-lowest border border-outline-variant font-code text-code-sm text-on-surface-variant hover:border-primary cursor-pointer"
                        >
                          {task.status}
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveTask(task.id, 'up')}
                          aria-label="Move up"
                          className="p-0.5 text-outline hover:text-on-surface disabled:opacity-30 cursor-pointer"
                        >
                          <Icon name="arrow_upward" className="text-body-sm" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === planTasks.length - 1}
                          onClick={() => onMoveTask(task.id, 'down')}
                          aria-label="Move down"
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
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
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
                      placeholder="Add a task..."
                      className="flex-1 min-w-0 bg-surface-container-lowest border border-outline-variant rounded-md px-gutter-sm py-1.5 font-body text-body-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newTaskLabel.trim()) return;
                        onAddTask(newTaskLabel.trim());
                        setNewTaskLabel('');
                      }}
                      className="px-gutter-sm py-1.5 rounded-md bg-surface-container-high border border-outline-variant text-on-surface hover:border-primary font-label text-label-sm cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Inline Edit Blueprint */}
                {editOpen && (
                  <div className="p-gutter-sm rounded-lg bg-surface-container-lowest border border-primary/50 grid grid-cols-1 md:grid-cols-3 gap-gutter-sm forge-enter">
                    <input
                      type="text"
                      value={editFiles}
                      onChange={(e) => setEditFiles(e.target.value)}
                      placeholder="Files (comma-separated)"
                      className="px-gutter-sm py-1.5 rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                    <input
                      type="text"
                      value={editDb}
                      onChange={(e) => setEditDb(e.target.value)}
                      placeholder="DB schema"
                      className="px-gutter-sm py-1.5 rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editRoutes}
                        onChange={(e) => setEditRoutes(e.target.value)}
                        placeholder="Routes"
                        className="flex-1 min-w-0 px-gutter-sm py-1.5 rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        className="px-gutter-sm py-1.5 rounded bg-tertiary text-on-tertiary font-label text-label-sm cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-gutter-sm pt-2 border-t border-outline-variant/60">
                  <button
                    type="button"
                    onClick={() => setEditOpen((prev) => !prev)}
                    className="px-gutter-md py-1.5 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary font-label text-label-sm cursor-pointer"
                  >
                    {editOpen ? 'Close Edit' : 'Edit Plan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void onOpenIde()}
                    disabled={isBuilding || isPlanning}
                    className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-md bg-primary-container text-white hover:bg-primary hover:text-on-primary forge-transition font-label text-label-sm cursor-pointer disabled:opacity-60"
                  >
                    <span>{isBuilding ? 'Building…' : 'Build This Plan'}</span>
                    <Icon name="arrow_forward" className="text-body-sm" />
                  </button>
                </div>
              </div>
            </details>
          </>
        )}

        {/* Calm, Sober Prompt Composer */}
        <div className="forge-enter rounded-xl bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm focus-within:border-primary/70 forge-transition">
          <label htmlFor="entry-prompt" className="sr-only">Describe what to build</label>
          <textarea
            id="entry-prompt"
            rows={hasSession ? 2 : 3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSubmit();
              }
            }}
            placeholder={
              promptMode === 'design'
                ? 'Describe your website or app to design its system map, palette & UI screens...'
                : promptMode === 'plan'
                ? 'Describe your app to draft an editable plan first...'
                : 'Describe your app — Forge builds and previews it immediately...'
            }
            className="w-full bg-transparent border-0 p-1 font-body text-body-md text-on-surface placeholder:text-outline focus:outline-none resize-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant/60">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <button
                type="button"
                onClick={onOpenModal}
                aria-label="Datasets and connectors"
                className="p-1.5 rounded-md text-outline hover:text-on-surface hover:bg-surface-container-high cursor-pointer forge-transition"
              >
                <Icon name="attach_file" className="text-body-md" />
              </button>

              {/* Clean Design / Plan / Build Mode Switcher */}
              <div role="tablist" aria-label="Prompt mode" className="inline-flex p-0.5 rounded-lg bg-surface-container-lowest border border-outline-variant/70 gap-0.5">
                <button
                  role="tab"
                  type="button"
                  aria-selected={promptMode === 'design'}
                  onClick={() => onPromptModeChange('design')}
                  className={`px-gutter-sm py-1 rounded-md font-label text-label-sm cursor-pointer forge-transition ${
                    promptMode === 'design'
                      ? 'bg-surface-container-high text-secondary'
                      : 'text-outline hover:text-on-surface'
                  }`}
                >
                  Design
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={promptMode === 'plan'}
                  onClick={() => onPromptModeChange('plan')}
                  className={`px-gutter-sm py-1 rounded-md font-label text-label-sm cursor-pointer forge-transition ${
                    promptMode === 'plan'
                      ? 'bg-surface-container-high text-tertiary'
                      : 'text-outline hover:text-on-surface'
                  }`}
                >
                  Plan
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={promptMode === 'build'}
                  onClick={() => onPromptModeChange('build')}
                  className={`px-gutter-sm py-1 rounded-md font-label text-label-sm cursor-pointer forge-transition ${
                    promptMode === 'build'
                      ? 'bg-surface-container-high text-primary'
                      : 'text-outline hover:text-on-surface'
                  }`}
                >
                  Build
                </button>
              </div>

              {promptMode === 'design' && (
                <select
                  aria-label="Design style preset"
                  value={stylePreset}
                  onChange={(e) => setStylePreset(e.target.value)}
                  className="bg-surface-container-lowest border border-outline-variant/70 rounded-md px-2 py-1 font-code text-code-sm text-on-surface-variant focus:border-secondary focus:outline-none cursor-pointer"
                >
                  {STYLE_PRESETS.map((preset) => (
                    <option key={preset} value={preset}>
                      {preset}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={isPlanning || isBuilding || isDesigning || !prompt.trim()}
              className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-white forge-transition font-label text-label-sm whitespace-nowrap cursor-pointer disabled:opacity-40"
            >
              <span>
                {isDesigning
                  ? 'Designing…'
                  : isPlanning
                  ? 'Planning…'
                  : isBuilding
                  ? 'Building…'
                  : promptMode === 'design'
                  ? 'Design System'
                  : promptMode === 'plan'
                  ? 'Create Plan'
                  : 'Build Now'}
              </span>
              <Icon name="arrow_upward" className="text-body-sm" />
            </button>
          </div>
        </div>

        {/* Quiet Quick-Start Chips & Presets (Empty state only) */}
        {!hasSession && (
          <div className="forge-enter flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-center gap-gutter-xs">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  onClick={() => void handleSubmit(qp.prompt)}
                  className="px-gutter-md py-1.5 rounded-full bg-surface-container border border-outline-variant/60 hover:border-primary/70 hover:text-primary text-on-surface-variant font-label text-label-sm cursor-pointer forge-transition"
                >
                  {qp.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm pt-2">
              {(Object.keys(PORTFOLIO_PRESETS) as PresetId[]).map((key) => {
                const p = PORTFOLIO_PRESETS[key];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(p.id);
                      void onSendPrompt(p.prompt, 'build');
                    }}
                    className="text-left p-gutter-md rounded-lg bg-surface-container-low border border-outline-variant/60 hover:border-primary/60 hover:bg-surface-container forge-transition cursor-pointer flex flex-col gap-1"
                  >
                    <span className="font-headline text-title-sm text-on-surface">{p.title}</span>
                    <span className="font-body text-body-sm text-outline line-clamp-2">{p.description}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
