import { useState } from 'react';
import { Icon } from './Icon';
import { buildPreviewSrcDoc } from '../data/presets';
import type {
  BuildStreamState,
  ConsoleEntry,
  CooldownState,
  PresetId,
  QaCheckItem,
  WorkspaceFile,
} from '../types/forge';

interface MobileCompanionProps {
  files: WorkspaceFile[];
  selectedFile: string;
  onSelectFile: (path: string) => void;
  consoleLogs: ConsoleEntry[];
  cooldown: CooldownState;
  qaChecks: QaCheckItem[];
  activePreset: PresetId | 'default';
  previewHtmlOverride?: string | null;
  previewRefreshKey?: number;
  streamState?: BuildStreamState;
  onSendPrompt: (prompt: string) => Promise<void>;
  onBuild: () => Promise<void>;
  onBackChat: () => void;
  onOpenModal: () => void;
  onTrigger429Demo: () => Promise<void>;
}

type MobileTab = 'chat' | 'code' | 'preview' | 'logs';

export function MobileCompanion({
  files,
  selectedFile,
  onSelectFile,
  consoleLogs,
  cooldown,
  qaChecks,
  activePreset,
  previewHtmlOverride,
  previewRefreshKey = 0,
  streamState,
  onSendPrompt,
  onBuild,
  onBackChat,
  onOpenModal,
  onTrigger429Demo,
}: MobileCompanionProps) {
  const [tab, setTab] = useState<MobileTab>('chat');
  const [prompt, setPrompt] = useState('');
  const currentFile = files.find((f) => f.path === selectedFile) || files[0];
  const passCount = qaChecks.filter((c) => c.status === 'PASS').length;

  const handleSend = async () => {
    const clean = prompt.trim();
    if (!clean) return;
    setPrompt('');
    await onSendPrompt(clean);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col bg-surface text-on-surface lg:hidden">
      {/* Compact Mobile Header */}
      <header className="min-h-[44px] px-gutter-md py-gutter-xs bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <button
            type="button"
            onClick={onBackChat}
            className="w-6 h-6 rounded bg-primary text-on-primary flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Back to Chat"
          >
            <Icon name="deployed_code" className="text-body-md" />
          </button>
          <span className="font-headline text-title-sm text-on-surface">Forge</span>
          <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container border border-outline-variant font-code text-code-sm text-primary whitespace-nowrap">
            Forge v1
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
            streamState?.active
              ? 'bg-secondary/20 text-secondary border border-secondary/40'
              : 'bg-tertiary-container text-on-tertiary-container'
          }`}
        >
          {streamState?.active ? 'Streaming' : 'Ready'}
        </span>
      </header>

      {/* Compact 429 Cooldown Banner (always visible at 390px) */}
      <div
        role="alert"
        className={`mx-gutter-md mt-gutter-sm px-gutter-sm py-gutter-xs rounded border flex items-center justify-between gap-gutter-xs ${
          cooldown.active
            ? 'bg-error-container text-on-error-container border-error'
            : 'bg-surface-container-high text-on-surface-variant border-outline-variant'
        }`}
      >
        <div className="flex items-center gap-gutter-xs min-w-0">
          <Icon name="schedule" className={`text-body-sm shrink-0 ${cooldown.active ? '' : 'text-secondary'}`} />
          <span className="font-label text-label-sm truncate">
            {cooldown.active
              ? `429 Cooldown · Backoff x${Math.max(2, cooldown.attempt)}`
              : '429 Guard · Backoff x2'}
          </span>
        </div>
        {cooldown.active ? (
          <span className="font-code text-code-sm tabular-nums whitespace-nowrap shrink-0">
            Retry {cooldown.retryAfterSec}s
          </span>
        ) : (
          <button
            type="button"
            onClick={() => void onTrigger429Demo()}
            className="font-code text-code-sm text-secondary hover:text-on-surface whitespace-nowrap shrink-0 cursor-pointer"
          >
            Test 429
          </button>
        )}
      </div>

      {/* Compact Database & QA Parity Strip */}
      <div className="mx-gutter-md mt-gutter-xs flex items-center justify-between gap-gutter-xs">
        <button
          type="button"
          onClick={() => setTab('logs')}
          className="flex-1 min-w-0 px-gutter-sm py-gutter-xs rounded bg-surface-container border border-outline-variant flex items-center justify-between font-code text-code-sm text-on-surface cursor-pointer"
        >
          <span className="inline-flex items-center gap-gutter-xs">
            <Icon name="database" className="text-body-sm text-secondary" />
            <span>DB</span>
          </span>
          <span className="text-tertiary tabular-nums">3 tables</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('preview')}
          className="flex-1 min-w-0 px-gutter-sm py-gutter-xs rounded bg-surface-container border border-outline-variant flex items-center justify-between font-code text-code-sm text-on-surface cursor-pointer"
        >
          <span className="inline-flex items-center gap-gutter-xs">
            <Icon name="verified" className="text-body-sm text-tertiary" />
            <span>QA</span>
          </span>
          <span className="text-tertiary tabular-nums">{passCount}/{qaChecks.length} PASS</span>
        </button>
      </div>

      {/* Live Build Step + Active File Mirror Strip (390px safe, no horizontal overflow) */}
      {streamState && (streamState.active || streamState.bundleId) && (
        <div
          role="status"
          aria-live="polite"
          className={`mx-gutter-md mt-gutter-xs px-gutter-sm py-gutter-xs rounded border flex items-center justify-between gap-gutter-xs min-w-0 ${
            streamState.active
              ? 'bg-surface-container-low border-secondary text-on-surface'
              : 'bg-surface-container-low border-tertiary/50 text-on-surface-variant'
          }`}
        >
          <div className="flex items-center gap-gutter-xs min-w-0">
            <Icon
              name={streamState.active ? 'progress_activity' : 'check_circle'}
              className={`text-body-sm shrink-0 ${
                streamState.active ? 'text-secondary animate-spin' : 'text-tertiary'
              }`}
            />
            <span className="font-code text-code-sm truncate">
              {streamState.active
                ? streamState.activeFile
                  ? `Writing ${streamState.activeFile.split('/').pop()}`
                  : streamState.steps[streamState.steps.length - 1]?.text || 'Thinking…'
                : `Done · ${streamState.bundleId} (${streamState.steps.filter((s) => s.done).length}/${streamState.steps.length})`}
            </span>
          </div>
          <span className="font-code text-code-sm tabular-nums whitespace-nowrap shrink-0 text-tertiary">
            {streamState.active
              ? `${streamState.steps.filter((s) => s.done).length}/${Math.max(4, streamState.steps.length)}`
              : 'Live'}
          </span>
        </div>
      )}

      {/* Main Scrollable Content */}
      <main className="flex-1 p-gutter-md pb-20 flex flex-col gap-gutter-md overflow-y-auto overflow-x-hidden">
        {tab === 'chat' && (
          <section aria-label="Chat and Plan" className="flex-1 flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <div className="p-gutter-sm rounded bg-surface-container-high border border-outline-variant flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-primary">You</span>
                  <span className="font-code text-code-sm text-outline tabular-nums">22:14</span>
                </div>
                <p className="font-body text-body-sm text-on-surface text-pretty">
                  Wire /api/plan and /api/build with JSON-only errors, fetchJsonSafe guards, and 429 backoff.
                </p>
              </div>

              <article className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col gap-gutter-sm">
                <header className="flex items-center justify-between">
                  <h2 className="font-title text-title-sm text-on-surface">Plan · 4 Files</h2>
                  <span className="font-label text-label-sm text-tertiary">Ready</span>
                </header>
                <ul className="p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant flex flex-col gap-gutter-xs font-code text-code-sm">
                  <li className="flex items-center justify-between gap-gutter-xs">
                    <span className="truncate">server/routes/plan.ts</span>
                    <span className="text-tertiary">+64</span>
                  </li>
                  <li className="flex items-center justify-between gap-gutter-xs">
                    <span className="truncate">server/routes/build.ts</span>
                    <span className="text-tertiary">+82</span>
                  </li>
                  <li className="flex items-center justify-between gap-gutter-xs">
                    <span className="truncate">lib/fetchJsonSafe.js</span>
                    <span className="text-secondary">~38</span>
                  </li>
                </ul>
                <footer className="flex items-center gap-gutter-xs pt-gutter-xs">
                  <button
                    type="button"
                    onClick={() => void onBuild()}
                    className="flex-1 py-gutter-xs rounded bg-primary text-on-primary font-label text-label-sm cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('code')}
                    className="px-gutter-md py-gutter-xs rounded bg-surface-container-high text-on-surface border border-outline-variant font-label text-label-sm cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void onBuild()}
                    className="px-gutter-md py-gutter-xs rounded bg-surface-container-high text-on-surface border border-outline-variant font-label text-label-sm cursor-pointer"
                  >
                    Build
                  </button>
                </footer>
              </article>
            </div>

            <div className="p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant flex flex-col gap-gutter-sm">
              <label htmlFor="m-prompt" className="sr-only">Prompt Forge</label>
              <input
                id="m-prompt"
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSend();
                }}
                placeholder="Ask Forge to plan or build..."
                className="w-full bg-transparent border-0 p-0 font-body text-body-sm text-on-surface placeholder:text-outline focus:outline-none"
              />
              <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant">
                <div className="flex items-center gap-gutter-xs">
                  <button
                    type="button"
                    onClick={onOpenModal}
                    aria-label="Attach dataset"
                    className="p-gutter-xs rounded text-outline hover:text-on-surface cursor-pointer"
                  >
                    <Icon name="attach_file" className="text-body-md" />
                  </button>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-surface-container-high text-primary border border-outline-variant font-label text-label-sm whitespace-nowrap">
                    Deterministic Planner
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSend()}
                  className="px-gutter-sm py-gutter-xs rounded bg-primary text-on-primary font-label text-label-sm cursor-pointer"
                >
                  Send
                </button>
              </div>
            </div>
          </section>
        )}

        {tab === 'code' && (
          <section aria-label="Code Editor" className="flex-1 flex flex-col gap-gutter-sm min-w-0">
            <div className="flex items-center justify-between gap-gutter-sm">
              <label htmlFor="m-file-select" className="sr-only">Select file</label>
              <select
                id="m-file-select"
                value={selectedFile}
                onChange={(e) => onSelectFile(e.target.value)}
                className="flex-1 min-w-0 rounded bg-surface-container border border-outline-variant px-gutter-sm py-gutter-xs font-code text-code-sm text-on-surface focus:border-primary focus:outline-none"
              >
                {files.map((f) => (
                  <option key={f.path} value={f.path}>{f.path}</option>
                ))}
              </select>
              <span className="font-code text-code-sm text-secondary whitespace-nowrap">Saved</span>
            </div>
            <div className="flex-1 p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant font-code text-code-sm text-on-surface overflow-x-auto">
              <pre className="whitespace-pre tabular-nums">
                {currentFile.content
                  .split('\n')
                  .map((line, i) => `${i + 1}  ${line}`)
                  .join('\n')}
              </pre>
            </div>
          </section>
        )}

        {tab === 'preview' && (
          <section aria-label="Live Preview" className="flex-1 flex flex-col gap-gutter-sm">
            <div className="rounded-md bg-surface-container border border-outline-variant overflow-hidden flex flex-col">
              <div className="px-gutter-sm py-gutter-xs bg-surface-container-high border-b border-outline-variant flex items-center justify-between">
                <span className="font-code text-code-sm text-outline">localhost:3000</span>
                <span className="font-code text-code-sm text-tertiary tabular-nums">200 OK</span>
              </div>
              <iframe
                key={`${activePreset}-${previewRefreshKey}`}
                title="Mobile sandbox preview"
                sandbox="allow-scripts"
                srcDoc={previewHtmlOverride || buildPreviewSrcDoc(activePreset)}
                className="w-full h-[300px] border-0 bg-surface"
              />
            </div>
          </section>
        )}

        {tab === 'logs' && (
          <section aria-label="Logs and Server" className="flex-1 flex flex-col gap-gutter-sm">
            <div className="p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant font-code text-code-sm text-on-surface-variant flex flex-col gap-gutter-xs">
              {consoleLogs.map((log) => (
                <p key={log.id} className="break-words">
                  <span
                    className={
                      log.tone === 'tertiary'
                        ? 'text-tertiary'
                        : log.tone === 'secondary'
                        ? 'text-secondary'
                        : log.tone === 'error'
                        ? 'text-error'
                        : 'text-primary'
                    }
                  >
                    [{log.source}]
                  </span>{' '}
                  {log.message}
                </p>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Fixed Bottom Tab Navigation (4 tabs) */}
      <nav
        aria-label="Mobile workspace tabs"
        className="fixed bottom-0 left-0 right-0 z-30 bg-surface-container-low border-t border-outline-variant grid grid-cols-4"
      >
        {(
          [
            { id: 'chat', label: 'Chat/Plan', icon: 'auto_awesome' },
            { id: 'code', label: 'Code', icon: 'code' },
            { id: 'preview', label: 'Preview', icon: 'web' },
            { id: 'logs', label: 'Logs', icon: 'terminal' },
          ] as Array<{ id: MobileTab; label: string; icon: string }>
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-selected={active}
              className={`py-gutter-sm flex flex-col items-center gap-gutter-xs cursor-pointer ${
                active ? 'text-primary' : 'text-outline'
              }`}
            >
              <Icon name={item.icon} className="text-body-md" />
              <span className="font-label text-label-sm whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
