// ---------------------------------------------------------------------------
// Automated Security, Persistence, Bundler & Regression Test Suite for Forge
// Run: npm run test:security   (or: npx tsx scripts/test-forge.ts)
// ---------------------------------------------------------------------------
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  escapeHtml,
  isSafeFilePath,
  isSafeHexColor,
  isSafeRoute,
  isValidId,
  sanitizeMockupHtml,
  sanitizeRecipePayload,
  validatePrompt,
} from '../server/engine/security.ts';
import { renderRichPreviewApp } from '../server/engine/previewTemplates.ts';
import { bundleReactPreview } from '../server/engine/previewBundler.ts';
import { getStoreInfo, reloadStoreFromDisk, saveDesignSpec, getDesignSpec } from '../server/engine/store.ts';

const BASE_URL = process.env.FORGE_TEST_URL || 'http://127.0.0.1:3000';

type TestResult = { name: string; ok: boolean; detail: string };
const results: TestResult[] = [];

async function runTest(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    results.push({ name, ok: true, detail: 'PASS' });
    console.log(`PASS  ${name}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ name, ok: false, detail: msg });
    console.error(`FAIL  ${name} -> ${msg}`);
  }
}

async function main() {
  // 1. Unit tests for security validators
  await runTest('escapeHtml neutralizes script tags & attributes', () => {
    const out = escapeHtml(`<script>alert("xss")</script>'&`);
    assert.ok(!out.includes('<script>'));
    assert.ok(out.includes('&lt;script&gt;'));
    assert.ok(out.includes('&quot;xss&quot;'));
    assert.ok(out.includes('&#39;'));
    assert.ok(out.includes('&amp;'));
  });

  await runTest('validatePrompt rejects empty and oversized (>8KB) prompts', () => {
    assert.equal(validatePrompt('').ok, false);
    assert.equal(validatePrompt('   ').ok, false);
    assert.equal(validatePrompt('x'.repeat(9000)).ok, false);
    const okRes = validatePrompt('Build a clean habit tracker app');
    assert.equal(okRes.ok, true);
  });

  await runTest('path/route/id/color validators block unsafe values', () => {
    assert.equal(isValidId('bld_abc123'), true);
    assert.equal(isValidId('../../etc/passwd'), false);
    assert.equal(isSafeRoute('/api/users'), true);
    assert.equal(isSafeRoute('javascript:alert(1)'), false);
    assert.equal(isSafeFilePath('src/App.tsx'), true);
    assert.equal(isSafeFilePath('../secret.env'), false);
    assert.equal(isSafeHexColor('#FF516A'), '#FF516A');
    assert.equal(isSafeHexColor('red;background:url(evil)'), '#211F20');
  });

  await runTest('sanitizeRecipePayload rejects script tags and unsafe routes', () => {
    const bad = sanitizeRecipePayload({
      prompt: 'test',
      domain: 'demo',
      components: ['<script>x</script>'],
      routes: ['javascript:alert(1)'],
      files: ['../../etc/passwd'],
    });
    assert.equal(bad.ok, false);
  });

  await runTest('sanitizeMockupHtml strips script tags & inline event handlers', () => {
    const dirty = `<div onclick="alert(1)"><script>evil()</script><a href="javascript:alert(2)">ok</a></div>`;
    const clean = sanitizeMockupHtml(dirty);
    assert.ok(!clean.includes('<script'));
    assert.ok(!clean.includes('onclick='));
    assert.ok(!clean.includes('javascript:'));
  });

  // 2. Preview DOM XSS escaping regression checks
  await runTest('Kanban preview template uses safe HTML escaping', () => {
    const html = renderRichPreviewApp({
      buildId: 'bld_test_kanban',
      prompt: 'kanban board test',
      domain: 'software',
      domainTitle: 'Test <script>alert(1)</script> Board',
      routes: ['/'],
      chosenIds: ['kanban-workflow'],
    });
    assert.ok(!html.includes('<script>alert(1)</script>'));
    assert.ok(html.includes('escHtml('));
  });

  await runTest('CLI preview template avoids unsafe innerHTML concatenation', () => {
    const html = renderRichPreviewApp({
      buildId: 'bld_test_cli',
      prompt: 'cli terminal test',
      domain: 'cli',
      domainTitle: 'Test CLI',
      routes: ['/'],
      chosenIds: ['agent-tool-runner'],
    });
    assert.ok(!html.includes('out.innerHTML +='));
    assert.ok(html.includes('textContent'));
  });

  // 3. Real esbuild React preview bundler
  await runTest('esbuild bundler compiles valid TSX and blocks node fs imports', async () => {
    const okBundle = await bundleReactPreview(
      [
        {
          path: 'src/App.tsx',
          content: `import React from 'react'; export default function App(){ return <h1>Hello Forge</h1>; }`,
        },
      ],
      'Test App'
    );
    assert.equal(okBundle.ok, true);
    assert.ok(okBundle.html.includes('ForgeErrorBoundary'));

    const blockedBundle = await bundleReactPreview(
      [
        {
          path: 'src/App.tsx',
          content: `import fs from 'node:fs'; export default function App(){ return <div>{String(!!fs)}</div>; }`,
        },
      ],
      'Blocked App'
    );
    assert.equal(blockedBundle.ok, false);
    assert.ok(String(blockedBundle.error || '').length > 0);
  });

  // 4. Atomic disk store persistence round-trip
  await runTest('atomic store persists design specs across reloadStoreFromDisk()', () => {
    const testId = `dsn_test_${Date.now().toString(36)}`;
    const now = new Date().toISOString();
    saveDesignSpec({
      id: testId,
      prompt: 'Regression test design',
      title: 'Regression Spec',
      mood: 'Precision Dark',
      palette: {
        surface: '#151314',
        container: '#211F20',
        primary: '#FFB2B7',
        secondary: '#FFC640',
        accent: '#64DCA0',
        text: '#EBE0E1',
        muted: '#A3A3A3',
      },
      typography: { displayFont: 'Schibsted Grotesk', bodyFont: 'Lato', monoFont: 'Spline Sans Mono' },
      spacing: { radius: '8px', density: 'balanced' },
      architectureNodes: [{ id: 'ui-1', label: 'App Shell', layer: 'ui', detail: 'Main view' }],
      architectureEdges: [],
      screens: [],
      source: 'user',
      createdAt: now,
      updatedAt: now,
    });
    reloadStoreFromDisk();
    const loaded = getDesignSpec(testId);
    assert.ok(loaded && loaded.title === 'Regression Spec');
    const info = getStoreInfo();
    assert.ok(info.designs >= 1);

    // Clean up synthetic test record so user Design Studio stays clean
    const storeFile = path.resolve(process.cwd(), 'data', 'forge-store.json');
    if (fs.existsSync(storeFile)) {
      const parsed = JSON.parse(fs.readFileSync(storeFile, 'utf-8')) as { designs?: Array<{ id: string }> };
      parsed.designs = (parsed.designs || []).filter((d) => d.id !== testId);
      fs.writeFileSync(storeFile, JSON.stringify(parsed, null, 2), 'utf-8');
      reloadStoreFromDisk();
    }
  });

  // 5. Live HTTP endpoint security & regression tests
  let serverReachable = true;
  try {
    const h = await fetch(`${BASE_URL}/api/health`);
    if (!h.ok) serverReachable = false;
  } catch {
    serverReachable = false;
  }

  if (serverReachable) {
    await runTest('HTTP security headers present on /api/health', async () => {
      const res = await fetch(`${BASE_URL}/api/health`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
      assert.equal(res.headers.get('x-powered-by'), null);
    });

    await runTest('POST /api/query blocks DROP TABLE with 400 JSON', async () => {
      const res = await fetch(`${BASE_URL}/api/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: 'DROP TABLE builds;' }),
      });
      assert.equal(res.status, 400);
      assert.ok((res.headers.get('content-type') || '').includes('application/json'));
      const data = (await res.json()) as { code?: string };
      assert.equal(data.code, 'READ_ONLY_SQL');
    });

    await runTest('POST /api/plan rejects 9KB prompt with 400 JSON', async () => {
      const res = await fetch(`${BASE_URL}/api/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'a'.repeat(9000) }),
      });
      assert.equal(res.status, 400);
      const data = (await res.json()) as { code?: string };
      assert.equal(data.code, 'PROMPT_TOO_LARGE');
    });

    await runTest('POST /api/recipes rejects malicious fields with 400 JSON', async () => {
      const res = await fetch(`${BASE_URL}/api/recipes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'evil',
          domain: 'evil',
          components: ['<script>x</script>'],
          routes: ['javascript:alert(1)'],
          files: ['../../etc/passwd'],
        }),
      });
      assert.equal(res.status, 400);
    });

    await runTest('GET /api/designs/:designId rejects invalid IDs with 400', async () => {
      const res = await fetch(`${BASE_URL}/api/designs/bad!id$chars`);
      assert.equal(res.status, 400);
    });

    await runTest('GET /api/connectors masks all secrets', async () => {
      const res = await fetch(`${BASE_URL}/api/connectors`);
      assert.equal(res.status, 200);
      const data = (await res.json()) as { connectors: Array<{ maskedPreview: string; detailLine: string }> };
      assert.ok(Array.isArray(data.connectors) && data.connectors.length > 0);
      for (const c of data.connectors) {
        assert.ok(c.maskedPreview.includes('•') || c.maskedPreview.includes('***'), `Unmasked preview: ${c.maskedPreview}`);
      }
    });

    await runTest('POST /api/qa/run returns all checks PASS', async () => {
      const res = await fetch(`${BASE_URL}/api/qa/run`, { method: 'POST' });
      assert.equal(res.status, 200);
      const data = (await res.json()) as { ok: boolean; passed: number; total: number; checks: Array<{ id: string; status: string }> };
      assert.ok(data.total >= 9, `Expected >=9 QA checks, got ${data.total}`);
      assert.equal(data.passed, data.total, `QA failed: ${JSON.stringify(data.checks.filter((c) => c.status !== 'PASS'))}`);
    });
  } else {
    console.log(`SKIP  Live HTTP tests (${BASE_URL} unreachable)`);
  }

  const passed = results.filter((r) => r.ok).length;
  console.log(`\nSummary: ${passed}/${results.length} tests passed`);
  if (passed !== results.length) {
    process.exit(1);
  }
}

void main();
