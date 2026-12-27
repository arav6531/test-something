// ---------------------------------------------------------------------------
// Forge Security, Validation, Headers & Rate Limiting Boundary
// Strict erasable TypeScript syntax for Node 22 native TS & tsx compatibility.
// ---------------------------------------------------------------------------
import type { NextFunction, Request, Response } from 'express';

export const MAX_PROMPT_LEN = 8000;
export const MAX_CODE_BYTES = 200_000;
export const MAX_RECIPE_ITEMS = 24;

export const ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
export const COMPONENT_ID_RE = /^[a-z0-9-]{1,48}$/;
export const SAFE_ROUTE_RE = /^\/[a-zA-Z0-9_/:.?&=-]{0,120}$/;
export const SAFE_FILE_PATH_RE = /^[a-zA-Z0-9._/-]{1,120}$/;
export const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

export function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidId(id: unknown): id is string {
  return typeof id === 'string' && ID_RE.test(id);
}

export function isSafeRoute(route: unknown): route is string {
  if (typeof route !== 'string') return false;
  const trimmed = route.trim();
  if (!trimmed || trimmed.length > 120) return false;
  if (/javascript:|data:|vbscript:|[\x00-\x1f]/i.test(trimmed)) return false;
  return SAFE_ROUTE_RE.test(trimmed);
}

export function isSafeFilePath(filePath: unknown): filePath is string {
  if (typeof filePath !== 'string') return false;
  const trimmed = filePath.trim();
  if (!trimmed || trimmed.startsWith('/') || trimmed.includes('\\') || trimmed.includes('..')) {
    return false;
  }
  if (/[\x00-\x1f]/.test(trimmed)) return false;
  return SAFE_FILE_PATH_RE.test(trimmed);
}

export function isSafeHexColor(color: unknown, fallback = '#211F20'): string {
  if (typeof color === 'string' && HEX_COLOR_RE.test(color.trim())) {
    return color.trim();
  }
  return fallback;
}

export function validatePrompt(raw: unknown): { ok: true; value: string } | { ok: false; code: string; message: string } {
  if (typeof raw !== 'string') {
    return { ok: false, code: 'BAD_REQUEST', message: 'Prompt must be a string.' };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, code: 'BAD_REQUEST', message: 'Missing required field: prompt' };
  }
  if (trimmed.length > MAX_PROMPT_LEN) {
    return {
      ok: false,
      code: 'PROMPT_TOO_LARGE',
      message: `Prompt exceeds maximum allowed length of ${MAX_PROMPT_LEN} characters.`,
    };
  }
  return { ok: true, value: trimmed };
}

export function sanitizeRecipePayload(body: Record<string, unknown>):
  | {
      ok: true;
      value: {
        prompt: string;
        domain: string;
        components: string[];
        routes: string[];
        files: string[];
      };
    }
  | { ok: false; code: string; message: string; field?: string } {
  const promptCheck = validatePrompt(body?.prompt);
  if (!promptCheck.ok) {
    return { ok: false, code: promptCheck.code, message: promptCheck.message, field: 'prompt' };
  }

  const rawDomain = typeof body?.domain === 'string' ? body.domain.trim().toLowerCase() : 'workspace';
  const domain = /^[a-z0-9_-]{1,40}$/.test(rawDomain) ? rawDomain : 'workspace';

  const rawComponents = Array.isArray(body?.components) ? body.components : [];
  const rawRoutes = Array.isArray(body?.routes) ? body.routes : [];
  const rawFiles = Array.isArray(body?.files) ? body.files : [];

  for (const c of rawComponents) {
    if (typeof c !== 'string' || !COMPONENT_ID_RE.test(c.trim())) {
      return {
        ok: false,
        code: 'INVALID_COMPONENT_ID',
        message: 'Component IDs must contain only lowercase letters, numbers, and hyphens.',
        field: 'components',
      };
    }
  }
  for (const r of rawRoutes) {
    if (!isSafeRoute(r)) {
      return {
        ok: false,
        code: 'INVALID_ROUTE',
        message: 'Routes must start with "/" and cannot contain unsafe schemes or control characters.',
        field: 'routes',
      };
    }
  }
  for (const f of rawFiles) {
    if (!isSafeFilePath(f)) {
      return {
        ok: false,
        code: 'INVALID_FILE_PATH',
        message: 'File paths must be safe relative paths without ".." or leading slashes.',
        field: 'files',
      };
    }
  }

  return {
    ok: true,
    value: {
      prompt: promptCheck.value,
      domain,
      components: Array.from(new Set(rawComponents.slice(0, MAX_RECIPE_ITEMS).map((s: string) => s.trim()))),
      routes: Array.from(new Set(rawRoutes.slice(0, MAX_RECIPE_ITEMS).map((s: string) => s.trim()))),
      files: Array.from(new Set(rawFiles.slice(0, MAX_RECIPE_ITEMS).map((s: string) => s.trim()))),
    },
  };
}

export function sanitizeMockupHtml(html: string): string {
  // Strip script tags, inline event handlers, dangerous embed/base/meta-refresh tags,
  // and unsafe javascript:/data:/vbscript: URLs from generated UI mockups.
  return String(html || '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<script\b[^>]*\/?>/gi, '')
    .replace(/<meta\b[^>]*http-equiv\s*=\s*["']refresh["'][^>]*>/gi, '')
    .replace(/<(base|object|embed|applet)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(base|object|embed|applet)\b[^>]*\/?>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\b(href|src)\s*=\s*["']\s*(?:javascript|vbscript):[^"']*["']/gi, '$1="#"');
}

export function applySecurityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  // Intentionally omit X-Frame-Options so the app functions inside embedded preview frames.
  next();
}

interface RateLimitBucket {
  timestamps: number[];
}

export function createRateLimiter(options: {
  name: string;
  windowMs: number;
  max: number;
}) {
  const buckets = new Map<string, RateLimitBucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'local';
    const key = `${options.name}:${clientIp}`;
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const bucket = buckets.get(key) || { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

    if (bucket.timestamps.length >= options.max) {
      const retryAfterSec = Math.max(1, Math.ceil((bucket.timestamps[0] + options.windowMs - now) / 1000));
      buckets.set(key, bucket);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        ok: false,
        status: 429,
        code: 'RATE_LIMITED',
        message: `Rate limit exceeded on ${options.name}. Retry in ${retryAfterSec}s.`,
        jsonOnly: true,
        retryAfter: retryAfterSec,
      });
    }

    bucket.timestamps.push(now);
    buckets.set(key, bucket);
    next();
  };
}
