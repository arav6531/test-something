import type { CooldownState, NetworkEntry } from '../types/forge';

export interface FetchJsonSafeOptions extends RequestInit {
  maxRetries?: number;
  baseDelayMs?: number;
  onCooldown?: (state: CooldownState) => void;
  onNetworkLog?: (entry: NetworkEntry) => void;
}

export interface FetchJsonSafeResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
  attempts: number;
  latencyMs: number;
  contentType: string;
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

export async function fetchJsonSafe<T = Record<string, unknown>>(
  url: string,
  options: FetchJsonSafeOptions = {}
): Promise<FetchJsonSafeResult<T>> {
  const {
    maxRetries = 2,
    baseDelayMs = 600,
    onCooldown,
    onNetworkLog,
    ...fetchInit
  } = options;

  const method = (fetchInit.method || 'GET').toUpperCase();
  const headers = new Headers(fetchInit.headers || {});
  if (fetchInit.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let attempt = 0;
  const startedAt = performance.now();

  while (attempt <= maxRetries) {
    const attemptStart = performance.now();
    try {
      const response = await fetch(url, { ...fetchInit, headers });
      const contentType = response.headers.get('content-type') || '';
      const latencyMs = Math.max(1, Math.round(performance.now() - attemptStart));

      // Guard: check content-type before calling response.json()
      if (!contentType.toLowerCase().includes('application/json')) {
        const rawText = await response.text();
        const snippet = rawText.replace(/\s+/g, ' ').slice(0, 200);
        const message = `Expected JSON response, got "${contentType || 'unknown'}" (HTTP ${response.status}): ${snippet}`;
        onNetworkLog?.({
          id: `net_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
          method,
          url,
          status: response.status,
          latencyMs,
          payloadPreview: message,
          timestamp: nowTime(),
          attempt: attempt + 1,
        });
        return {
          ok: false,
          status: response.status,
          data: null,
          error: message,
          attempts: attempt + 1,
          latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
          contentType,
        };
      }

      const data = (await response.json()) as T;
      const preview = JSON.stringify(data).slice(0, 140);

      onNetworkLog?.({
        id: `net_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
        method,
        url,
        status: response.status,
        latencyMs,
        payloadPreview: preview,
        timestamp: nowTime(),
        attempt: attempt + 1,
      });

      if (response.status === 429 && attempt < maxRetries) {
        const waitMs = Math.pow(2, attempt) * baseDelayMs;
        const retrySec = Math.max(1, Math.round(waitMs / 1000));
        onCooldown?.({
          active: true,
          retryAfterSec: retrySec,
          attempt: attempt + 1,
          payload: JSON.stringify({ status: 429, code: 'RATE_LIMIT', jsonOnly: true }),
        });
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        attempt += 1;
        continue;
      }

      if (response.status === 429) {
        onCooldown?.({
          active: true,
          retryAfterSec: 4,
          attempt: attempt + 1,
          payload: JSON.stringify({ status: 429, code: 'RATE_LIMIT', jsonOnly: true }),
        });
      }

      return {
        ok: response.ok,
        status: response.status,
        data,
        error: response.ok ? undefined : String((data as Record<string, unknown>)?.message || `HTTP ${response.status}`),
        attempts: attempt + 1,
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
        contentType,
      };
    } catch (err) {
      const latencyMs = Math.max(1, Math.round(performance.now() - attemptStart));
      const message = err instanceof Error ? err.message : 'Network error';
      onNetworkLog?.({
        id: `net_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
        method,
        url,
        status: 0,
        latencyMs,
        payloadPreview: message,
        timestamp: nowTime(),
        attempt: attempt + 1,
      });
      return {
        ok: false,
        status: 0,
        data: null,
        error: message,
        attempts: attempt + 1,
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
        contentType: '',
      };
    }
  }

  return {
    ok: false,
    status: 429,
    data: null,
    error: 'Rate limit retries exhausted',
    attempts: maxRetries + 1,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    contentType: 'application/json',
  };
}
