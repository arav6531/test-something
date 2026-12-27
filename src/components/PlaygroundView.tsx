import { useState } from 'react';
import { Icon } from './Icon';
import { fetchJsonSafe } from '../lib/fetchJsonSafe';
import type { CooldownState, EngineId, NetworkEntry, PlaygroundRun } from '../types/forge';

interface PlaygroundViewProps {
  onBackWorkspace: () => void;
  onBackChat: () => void;
  onNetworkLog: (entry: NetworkEntry) => void;
  onCooldown: (state: CooldownState) => void;
}

interface StreamApiResponse {
  ok: boolean;
  requestId: string;
  model: string;
  temperature: number;
  topP: number;
  contentType: string;
  ttftMs: number;
  totalMs: number;
  throughput: number;
  promptTokens: number;
  completionTokens: number;
  backoffAttempts: number;
  output: Record<string, unknown>;
}

const DEFAULT_OUTPUT = JSON.stringify(
  {
    status: 'ready',
    route: '/api/plan',
    files: [
      'server/routes/plan.ts',
      'server/routes/build.ts',
      'lib/fetchJsonSafe.js',
    ],
    retryPolicy: {
      onStatus: 429,
      strategy: 'exponential',
      baseMs: 1000,
      maxAttempts: 3,
    },
  },
  null,
  2
);

const DEFAULT_TELEMETRY = {
  requestId: 'req_9f2a4c',
  model: 'forge-engine-v1',
  contentType: 'application/json',
  ttftMs: 118,
  totalMs: 412,
  promptTokens: 146,
  completionTokens: 38,
  backoffAttempts: 0,
};

export function PlaygroundView({
  onBackWorkspace,
  onBackChat,
  onNetworkLog,
  onCooldown,
}: PlaygroundViewProps) {
  const [model, setModel] = useState<'forge-engine-v1' | EngineId>('forge-engine-v1');
  const [systemPrompt, setSystemPrompt] = useState(
    'You are Forge Planner. Output strict JSON plans with file paths, diff counts, and masked server-side connector references. Never emit raw HTML error dumps.'
  );
  const [userPrompt, setUserPrompt] = useState(
    'Generate /api/plan response schema with 429 exponential backoff metadata.'
  );
  const [temperature, setTemperature] = useState(0.3);
  const [topP, setTopP] = useState(0.95);
  const [streamBody, setStreamBody] = useState(DEFAULT_OUTPUT);
  const [streamState, setStreamState] = useState('38 tokens · complete');
  const [isStreaming, setIsStreaming] = useState(false);

  const [ttft, setTtft] = useState(118);
  const [totalMs, setTotalMs] = useState(412);
  const [throughput, setThroughput] = useState(94.2);
  const [retries, setRetries] = useState(0);
  const [telemetryJson, setTelemetryJson] = useState<Record<string, unknown>>(DEFAULT_TELEMETRY);
  const [recentRuns, setRecentRuns] = useState<PlaygroundRun[]>([
    { id: 'r1', methodPath: 'POST /api/plan', statusLabel: '200 · 118ms', tone: 'tertiary' },
    { id: 'r2', methodPath: 'POST /api/build', statusLabel: '429 · Backoff x1', tone: 'secondary' },
  ]);

  const applyPreset = (kind: 'planner' | 'reviewer') => {
    if (kind === 'planner') {
      setSystemPrompt(
        'You are Forge Planner. Output strict JSON plans with file paths, diff counts, and masked server-side connector references. Never emit raw HTML error dumps.'
      );
    } else {
      setSystemPrompt(
        'You are Forge Reviewer. Inspect fetchJsonSafe content-type guards, 429 exponential backoff, and JSON-only error middleware.'
      );
    }
  };

  const runStream = async () => {
    if (isStreaming || !userPrompt.trim()) return;
    setIsStreaming(true);
    setStreamBody('');
    setStreamState('streaming…');

    const res = await fetchJsonSafe<StreamApiResponse>('/api/playground/stream', {
      method: 'POST',
      body: JSON.stringify({
        model,
        systemPrompt,
        prompt: userPrompt,
        temperature,
        topP,
      }),
      onNetworkLog,
      onCooldown,
    });

    if (!res.ok || !res.data) {
      setStreamBody(res.error || 'Error running stream');
      setStreamState(`error · HTTP ${res.status}`);
      setIsStreaming(false);
      return;
    }

    const fullText = JSON.stringify(res.data.output, null, 2);
    const chunkSize = 18;
    for (let i = 0; i < fullText.length; i += chunkSize) {
      setStreamBody(fullText.slice(0, i + chunkSize));
      await new Promise((r) => setTimeout(r, 12));
    }

    setTtft(res.data.ttftMs);
    setTotalMs(res.data.totalMs);
    setThroughput(res.data.throughput);
    setRetries(res.data.backoffAttempts);
    setStreamState(`${res.data.completionTokens} tokens · streamed`);
    setTelemetryJson({
      requestId: res.data.requestId,
      model: res.data.model,
      temperature: res.data.temperature,
      topP: res.data.topP,
      contentType: res.data.contentType,
      ttftMs: res.data.ttftMs,
      totalMs: res.data.totalMs,
      promptTokens: res.data.promptTokens,
      completionTokens: res.data.completionTokens,
      backoffAttempts: res.data.backoffAttempts,
    });
    setRecentRuns((prev) => [
      {
        id: res.data!.requestId,
        methodPath: 'POST /api/playground/stream',
        statusLabel: `200 · ${res.data!.ttftMs}ms`,
        tone: 'tertiary',
      },
      ...prev.slice(0, 4),
    ]);
    setIsStreaming(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Top Workspace Header */}
      <header className="min-h-[44px] px-gutter-md py-gutter-xs bg-surface-container-low border-b border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-md flex-wrap">
          <button
            type="button"
            onClick={onBackWorkspace}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container text-on-surface border border-outline-variant hover:border-primary hover:bg-surface-container-high font-label text-label-sm cursor-pointer transition-colors duration-100"
          >
            <Icon name="arrow_back" className="text-body-sm" />
            <span>Workspace</span>
          </button>

          <div className="flex items-center gap-gutter-sm">
            <span className="w-7 h-7 rounded bg-primary text-on-primary flex items-center justify-center">
              <Icon name="deployed_code" className="text-title-md" />
            </span>
            <button
              type="button"
              onClick={onBackChat}
              className="font-headline text-title-md text-on-surface tracking-tight cursor-pointer"
            >
              Forge
            </button>
          </div>

          <span className="text-outline-variant" aria-hidden="true">/</span>

          <div className="flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface-container border border-outline-variant">
            <span className="font-code text-code-sm text-on-surface">AI Playground</span>
            <span className="text-outline-variant" aria-hidden="true">·</span>
            <span className="font-label text-label-sm text-primary">Standalone</span>
          </div>
        </div>

        <span
          role="status"
          className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-tertiary-container text-on-tertiary-container font-label text-label-sm whitespace-nowrap"
        >
          <Icon name="check_circle" className="text-body-sm" />
          <span>{isStreaming ? 'Streaming…' : 'Stream Ready'}</span>
        </span>
      </header>

      {/* 3-Column Playground Layout */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)_360px]">
        {/* 1. LEFT: Configuration */}
        <section aria-label="Model Configuration" className="flex flex-col bg-surface border-b lg:border-b-0 lg:border-r border-outline-variant p-gutter-md gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Configuration</h2>
            <span className="font-code text-code-sm text-outline">v1/stream</span>
          </div>

          <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col gap-gutter-sm">
            <label htmlFor="pg-model" className="font-label text-label-sm text-outline uppercase">Engine</label>
            <select
              id="pg-model"
              value={model}
              onChange={(e) => setModel(e.target.value as 'forge-engine-v1' | EngineId)}
              className="w-full rounded bg-surface-container-lowest border border-outline-variant px-gutter-sm py-gutter-xs font-code text-code-sm text-on-surface focus:border-primary focus:outline-none cursor-pointer"
            >
              <option value="forge-engine-v1">Forge Engine v1 (Native · Offline)</option>
              <option value="rule-planner">Rule Planner + Templates</option>
            </select>
            <div className="flex items-center justify-between font-code text-code-sm text-outline">
              <span>{model === 'rule-planner' ? 'Engine: Deterministic Rule Planner' : 'Engine: Forge Native (Offline)'}</span>
              <span className="text-tertiary">JSON-safe</span>
            </div>
          </div>

          <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col gap-gutter-sm flex-1">
            <div className="flex items-center justify-between">
              <label htmlFor="pg-system" className="font-label text-label-sm text-outline uppercase">System Prompt</label>
              <span className="font-code text-code-sm text-outline tabular-nums">{systemPrompt.length} chars</span>
            </div>
            <div className="flex flex-wrap gap-gutter-xs">
              <button
                type="button"
                onClick={() => applyPreset('planner')}
                className="px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary font-label text-label-sm cursor-pointer"
              >
                JSON Planner
              </button>
              <button
                type="button"
                onClick={() => applyPreset('reviewer')}
                className="px-gutter-sm py-gutter-xs rounded-sm bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary font-label text-label-sm cursor-pointer"
              >
                Code Reviewer
              </button>
            </div>
            <textarea
              id="pg-system"
              rows={6}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="flex-1 w-full p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant font-code text-code-sm text-on-surface focus:border-primary focus:outline-none resize-none"
            />
          </div>

          <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <label htmlFor="slider-temp" className="font-label text-label-sm text-on-surface">Temperature</label>
                <span className="font-code text-code-sm text-primary tabular-nums">{temperature.toFixed(2)}</span>
              </div>
              <input
                id="slider-temp"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <label htmlFor="slider-topp" className="font-label text-label-sm text-on-surface">Top-P</label>
                <span className="font-code text-code-sm text-secondary tabular-nums">{topP.toFixed(2)}</span>
              </div>
              <input
                id="slider-topp"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={topP}
                onChange={(e) => setTopP(Number(e.target.value))}
                className="w-full accent-secondary cursor-pointer"
              />
            </div>
          </div>
        </section>

        {/* 2. CENTER: Streaming Output */}
        <section aria-label="Streaming Output" className="flex flex-col bg-surface-container-lowest border-b lg:border-b-0 lg:border-r border-outline-variant">
          <div className="p-gutter-md bg-surface-container-low border-b border-outline-variant flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-md text-on-surface">Streaming Output</h2>
              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStreamBody('// Cleared. Click Run Stream to test.');
                    setStreamState('0 tokens · idle');
                  }}
                  className="px-gutter-sm py-gutter-xs rounded bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright font-label text-label-sm cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => void runStream()}
                  disabled={isStreaming}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-sm cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <Icon name="play_arrow" className="text-body-sm" />
                  <span>{isStreaming ? 'Streaming…' : 'Run Stream'}</span>
                </button>
              </div>
            </div>

            <label htmlFor="pg-user-prompt" className="sr-only">User Test Prompt</label>
            <input
              id="pg-user-prompt"
              type="text"
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void runStream();
              }}
              className="w-full px-gutter-sm py-gutter-sm rounded bg-surface-container-lowest border border-outline-variant font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex-1 p-gutter-md overflow-auto">
            <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between pb-gutter-xs border-b border-outline-variant">
                <span className="font-code text-code-sm text-tertiary">forge-engine · application/json</span>
                <span className="font-code text-code-sm text-outline tabular-nums">{streamState}</span>
              </div>
              <pre className="font-code text-code-md text-on-surface whitespace-pre-wrap break-words">
                {streamBody}
              </pre>
            </div>
          </div>
        </section>

        {/* 3. RIGHT: JSON Latency Telemetry */}
        <aside aria-label="JSON Latency Telemetry" className="flex flex-col bg-surface p-gutter-md gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Latency Telemetry</h2>
            <span role="status" className="px-gutter-sm py-gutter-xs rounded-full bg-tertiary-container text-on-tertiary-container font-label text-label-sm tabular-nums">
              200 OK
            </span>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="p-gutter-sm rounded bg-surface-container border border-outline-variant flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-outline">TTFT</span>
              <span className="font-code text-headline-md text-tertiary tabular-nums">{ttft}ms</span>
            </div>
            <div className="p-gutter-sm rounded bg-surface-container border border-outline-variant flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-outline">Total Latency</span>
              <span className="font-code text-headline-md text-on-surface tabular-nums">{totalMs}ms</span>
            </div>
            <div className="p-gutter-sm rounded bg-surface-container border border-outline-variant flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-outline">Throughput</span>
              <span className="font-code text-headline-md text-primary tabular-nums">{throughput}/s</span>
            </div>
            <div className="p-gutter-sm rounded bg-surface-container border border-outline-variant flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-outline">Retries (429)</span>
              <span className="font-code text-headline-md text-secondary tabular-nums">{retries}</span>
            </div>
          </div>

          <div className="p-gutter-md rounded-md bg-surface-container-lowest border border-outline-variant flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-outline uppercase">Telemetry JSON</span>
            <pre className="font-code text-code-sm text-on-surface-variant whitespace-pre-wrap break-words tabular-nums">
              {JSON.stringify(telemetryJson, null, 2)}
            </pre>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-outline uppercase">Recent Runs</span>
            {recentRuns.map((run) => (
              <div
                key={run.id}
                className="p-gutter-sm rounded bg-surface-container border border-outline-variant flex items-center justify-between gap-gutter-sm"
              >
                <span className="font-code text-code-sm text-on-surface truncate">{run.methodPath}</span>
                <span
                  className={`font-code text-code-sm tabular-nums whitespace-nowrap ${
                    run.tone === 'tertiary' ? 'text-tertiary' : run.tone === 'secondary' ? 'text-secondary' : 'text-error'
                  }`}
                >
                  {run.statusLabel}
                </span>
              </div>
            ))}
          </div>
        </aside>
      </main>
    </div>
  );
}
