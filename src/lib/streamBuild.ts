import type {
  BuildResultManifest,
  CooldownState,
  DiffPatch,
  NetworkEntry,
  PlanDecision,
  WorkspaceFile,
} from '../types/forge';

export type BuildStreamEvent =
  | { type: 'thinking'; step: number; text: string }
  | { type: 'file_start'; path: string }
  | { type: 'file_chunk'; path: string; code: string }
  | { type: 'log'; channel: 'console' | 'server' | 'terminal'; line: string }
  | {
      type: 'done';
      bundleId: string;
      buildId: string;
      zipUrl: string;
      bundleUrl: string;
      generatedFiles: WorkspaceFile[];
      diffs: DiffPatch;
      previewHtml: string;
      decision?: PlanDecision;
      result?: BuildResultManifest;
      sizeKb: number;
      latencyMs: number;
      message: string;
    };

export interface StreamBuildOptions {
  body: Record<string, unknown>;
  onEvent: (event: BuildStreamEvent) => void;
  onNetworkLog?: (entry: NetworkEntry) => void;
  onCooldown?: (state: CooldownState) => void;
  maxRetries?: number;
  baseDelayMs?: number;
}

export interface StreamBuildResult {
  ok: boolean;
  status: number;
  bundleId?: string;
  error?: string;
  attempts: number;
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

export async function streamBuild(options: StreamBuildOptions): Promise<StreamBuildResult> {
  const {
    body,
    onEvent,
    onNetworkLog,
    onCooldown,
    maxRetries = 2,
    baseDelayMs = 1000,
  } = options;

  let attempt = 0;

  while (attempt <= maxRetries) {
    attempt += 1;
    const start = performance.now();

    try {
      const response = await fetch('/api/build/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/x-ndjson, application/json',
        },
        body: JSON.stringify(body),
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      const latencyMs = Math.max(1, Math.round(performance.now() - start));

      // Handle JSON error envelopes (400 / 404 / 429 / 500)
      if (!response.ok || contentType.includes('application/json')) {
        const rawText = await response.text();
        let parsed: Record<string, unknown> | null = null;
        if (contentType.includes('application/json')) {
          try {
            parsed = JSON.parse(rawText) as Record<string, unknown>;
          } catch {
            parsed = null;
          }
        }

        const retryAfterHeader = Number(response.headers.get('retry-after') || 0);
        const retryAfterSec =
          retryAfterHeader > 0
            ? retryAfterHeader
            : typeof parsed?.retryAfter === 'number'
            ? parsed.retryAfter
            : Math.round((baseDelayMs * Math.pow(2, attempt - 1)) / 1000);

        onNetworkLog?.({
          id: `net_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
          method: 'POST',
          url: '/api/build/stream',
          status: response.status,
          latencyMs,
          payloadPreview: rawText.slice(0, 120) || '{"error":"empty"}',
          timestamp: nowTime(),
          attempt,
        });

        if (response.status === 429 && attempt <= maxRetries) {
          onCooldown?.({
            active: true,
            retryAfterSec,
            attempt,
            payload: rawText.slice(0, 200),
          });
          await new Promise((resolve) => setTimeout(resolve, retryAfterSec * 1000));
          continue;
        }

        const msg =
          (typeof parsed?.message === 'string' && parsed.message) ||
          (typeof parsed?.error === 'string' && parsed.error) ||
          `HTTP ${response.status}: ${rawText.slice(0, 200)}`;
        return { ok: false, status: response.status, error: msg, attempts: attempt };
      }

      // Guard against non-NDJSON HTML fallback
      if (!contentType.includes('application/x-ndjson')) {
        const snippet = (await response.text()).slice(0, 200);
        onNetworkLog?.({
          id: `net_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
          method: 'POST',
          url: '/api/build/stream',
          status: response.status,
          latencyMs,
          payloadPreview: snippet,
          timestamp: nowTime(),
          attempt,
        });
        return {
          ok: false,
          status: response.status,
          error: `Expected application/x-ndjson but got "${contentType || 'unknown'}": ${snippet}`,
          attempts: attempt,
        };
      }

      onCooldown?.({ active: false, retryAfterSec: 0, attempt: 1, payload: '' });

      if (!response.body) {
        return { ok: false, status: response.status, error: 'Stream body unavailable', attempts: attempt };
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let eventCount = 0;
      let doneBundleId: string | undefined;

      const processLine = (line: string) => {
        const trimmed = line.trim();
        if (!trimmed) return;
        try {
          const event = JSON.parse(trimmed) as BuildStreamEvent;
          eventCount += 1;
          if (event.type === 'done') {
            doneBundleId = event.bundleId;
          }
          onEvent(event);
        } catch {
          // Ignore partial or malformed lines safely
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          processLine(line);
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        processLine(buffer);
      }

      onNetworkLog?.({
        id: `net_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
        method: 'POST',
        url: '/api/build/stream',
        status: response.status,
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
        payloadPreview: JSON.stringify({
          stream: 'application/x-ndjson',
          events: eventCount,
          bundleId: doneBundleId || 'pending',
        }),
        timestamp: nowTime(),
        attempt,
      });

      return { ok: true, status: response.status, bundleId: doneBundleId, attempts: attempt };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error during build stream';
      if (attempt <= maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, baseDelayMs * Math.pow(2, attempt - 1)));
        continue;
      }
      return { ok: false, status: 0, error: msg, attempts: attempt };
    }
  }

  return { ok: false, status: 429, error: 'Stream retry attempts exhausted.', attempts: attempt };
}

export type AiBuildStreamEvent =
  | { type: 'thinking'; text: string }
  | { type: 'file_start'; path: string }
  | { type: 'file_chunk'; path: string; code: string }
  | {
      type: 'done';
      bundleId: string;
      files: Array<{ path: string; content: string }>;
      fileCount: number;
      sizeKb: number;
      entryHtml: string;
      bundleOk: boolean;
      bundleError: string | null;
      source: 'ai';
    }
  | { type: 'error'; status: number; code: string; message: string };

export interface StreamAiBuildOptions {
  prompt: string;
  designId?: string;
  existingFiles?: Array<{ path: string; content: string }>;
  onEvent: (event: AiBuildStreamEvent) => void;
  onNetworkLog?: (entry: NetworkEntry) => void;
  onCooldown?: (state: CooldownState) => void;
}

export async function streamAiBuild(options: StreamAiBuildOptions): Promise<{
  ok: boolean;
  status: number;
  code?: string;
  error?: string;
  bundleId?: string;
}> {
  const { prompt, designId, existingFiles, onEvent, onNetworkLog, onCooldown } = options;
  const start = performance.now();

  try {
    const response = await fetch('/api/ai/build/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/x-ndjson, application/json',
      },
      body: JSON.stringify({ prompt, designId, existingFiles }),
    });

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const latencyMs = Math.max(1, Math.round(performance.now() - start));

    if (!response.ok || contentType.includes('application/json')) {
      const rawText = await response.text();
      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        parsed = null;
      }

      onNetworkLog?.({
        id: `net_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
        method: 'POST',
        url: '/api/ai/build/stream',
        status: response.status,
        latencyMs,
        payloadPreview: rawText.slice(0, 120) || '{"error":"empty"}',
        timestamp: nowTime(),
      });

      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('retry-after') || parsed?.retryAfter || 10);
        onCooldown?.({
          active: true,
          retryAfterSec: retryAfter,
          attempt: 1,
          payload: rawText.slice(0, 200),
        });
      }

      const code = typeof parsed?.code === 'string' ? parsed.code : undefined;
      const msg =
        (typeof parsed?.message === 'string' && parsed.message) ||
        (typeof parsed?.error === 'string' && parsed.error) ||
        `HTTP ${response.status}: AI build stream failed`;
      return { ok: false, status: response.status, code, error: msg };
    }

    if (!response.body) {
      return { ok: false, status: response.status, error: 'AI stream body unavailable.' };
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let eventCount = 0;
    let doneBundleId: string | undefined;
    let streamErr: { status: number; code?: string; message: string } | null = null;

    const processLine = (line: string) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      try {
        const ev = JSON.parse(trimmed) as AiBuildStreamEvent;
        eventCount += 1;
        if (ev.type === 'done') doneBundleId = ev.bundleId;
        if (ev.type === 'error') streamErr = { status: ev.status, code: ev.code, message: ev.message };
        onEvent(ev);
      } catch {
        // Ignore partial lines safely
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) processLine(line);
    }
    buffer += decoder.decode();
    if (buffer.trim()) processLine(buffer);

    onNetworkLog?.({
      id: `net_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
      method: 'POST',
      url: '/api/ai/build/stream',
      status: streamErr ? (streamErr as { status: number }).status : response.status,
      latencyMs: Math.max(1, Math.round(performance.now() - start)),
      payloadPreview: JSON.stringify({ stream: 'ai-ndjson', events: eventCount, bundleId: doneBundleId || 'none' }),
      timestamp: nowTime(),
    });

    if (streamErr) {
      const errObj = streamErr as { status: number; code?: string; message: string };
      return { ok: false, status: errObj.status, code: errObj.code, error: errObj.message };
    }

    return { ok: true, status: response.status, bundleId: doneBundleId };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network error during AI build stream.',
    };
  }
}

