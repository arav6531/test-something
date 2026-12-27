import { useRef, useState } from 'react';
import { Icon } from './Icon';
import type { ConnectorRecord, DatasetColumn, DatasetRecord } from '../types/forge';

interface DatasetsConnectorsModalProps {
  open: boolean;
  onClose: () => void;
  connectors: ConnectorRecord[];
  learnedRecipesCount?: number;
  onExportRecipesJsonl?: () => void;
  onUploadDataset: (payload: { name: string; source: 'CSV' | 'JSONL'; rows: number; columns: DatasetColumn[] }) => Promise<DatasetRecord | null>;
  onInspectSchema: (uri: string) => Promise<{ rows: number; columns: DatasetColumn[] } | null>;
  onRotateSecret: (payload: { keyName: string; rawSecret: string }) => Promise<ConnectorRecord | null>;
  onTestConnector: (id: string) => Promise<void>;
}

function inferType(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return 'string';
  if (/^-?\d+$/.test(trimmed)) return 'int64';
  if (/^-?\d+\.\d+$/.test(trimmed)) return 'float64';
  if (trimmed === 'true' || trimmed === 'false') return 'bool';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';
  return 'string';
}

export function DatasetsConnectorsModal({
  open,
  onClose,
  connectors,
  learnedRecipesCount = 0,
  onExportRecipesJsonl,
  onUploadDataset,
  onInspectSchema,
  onRotateSecret,
  onTestConnector,
}: DatasetsConnectorsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const [registryUri, setRegistryUri] = useState('forge://codegen-v2');
  const [inspectRows, setInspectRows] = useState(18500);
  const [inspectColumns, setInspectColumns] = useState<DatasetColumn[]>([
    { name: 'prompt', type: 'string' },
    { name: 'patch_diff', type: 'text' },
    { name: 'lang', type: 'enum(ts,py,go,rs)' },
    { name: 'latency_ms', type: 'int64' },
  ]);
  const [inspectPulse, setInspectPulse] = useState(false);
  const [inspecting, setInspecting] = useState(false);

  const [rotateOpen, setRotateOpen] = useState(false);
  const [envKey, setEnvKey] = useState('FORGE_SIGNING_KEY');
  const [envRaw, setEnvRaw] = useState('');
  const [rotateStatus, setRotateStatus] = useState('Raw token stays server-side');
  const [testingId, setTestingId] = useState<string | null>(null);

  if (!open) return null;

  const parseAndUploadFile = async (file: File) => {
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const isJsonl = file.name.toLowerCase().endsWith('.jsonl') || file.name.toLowerCase().endsWith('.json');
      let columns: DatasetColumn[] = [];
      let rows = lines.length;

      if (isJsonl) {
        try {
          const sample = JSON.parse(lines[0]) as Record<string, unknown>;
          columns = Object.entries(sample).slice(0, 8).map(([k, v]) => ({
            name: k,
            type: typeof v === 'number' ? (Number.isInteger(v) ? 'int64' : 'float64') : typeof v === 'boolean' ? 'bool' : typeof v === 'object' ? 'json' : 'string',
          }));
        } catch {
          columns = [{ name: 'prompt', type: 'string' }, { name: 'output', type: 'text' }];
        }
      } else {
        const headers = (lines[0] || '').split(',').map((h) => h.trim().replace(/^"|"$/g, '')).filter(Boolean);
        const firstVals = (lines[1] || '').split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
        rows = Math.max(1, lines.length - 1);
        columns = headers.slice(0, 8).map((h, i) => ({
          name: h,
          type: inferType(firstVals[i] || ''),
        }));
      }

      const uploaded = await onUploadDataset({
        name: file.name,
        source: isJsonl ? 'JSONL' : 'CSV',
        rows,
        columns,
      });

      if (uploaded) {
        setUploadStatus(`Loaded ${uploaded.name} (${uploaded.rows.toLocaleString()} rows)`);
        setInspectRows(uploaded.rows);
        setInspectColumns(uploaded.columns);
      }
    } catch {
      setUploadStatus('Could not parse file. Ensure valid UTF-8 CSV or JSONL.');
    }
  };

  const handleSampleLoad = async () => {
    const uploaded = await onUploadDataset({
      name: 'eval_samples.jsonl',
      source: 'JSONL',
      rows: 1240,
      columns: [
        { name: 'prompt', type: 'string' },
        { name: 'expected_json', type: 'json' },
        { name: 'latency_ms', type: 'int64' },
      ],
    });
    if (uploaded) {
      setUploadStatus('Loaded eval_samples.jsonl (1,240 rows)');
      setInspectRows(uploaded.rows);
      setInspectColumns(uploaded.columns);
    }
  };

  const handleInspect = async () => {
    const trimmed = registryUri.trim();
    if (!trimmed) return;
    setInspecting(true);
    const result = await onInspectSchema(trimmed);
    setInspecting(false);
    if (result) {
      setInspectRows(result.rows);
      setInspectColumns(result.columns);
      setInspectPulse(true);
      setTimeout(() => setInspectPulse(false), 450);
    }
  };

  const handleSaveSecret = async () => {
    const key = envKey.trim() || 'FORGE_SIGNING_KEY';
    const rotated = await onRotateSecret({ keyName: key, rawSecret: envRaw });
    if (rotated) {
      setEnvRaw('');
      setRotateStatus(`${rotated.keyName} rotated · ${rotated.maskedPreview} · 200 OK`);
    }
  };

  const handleTest = async (id: string) => {
    setTestingId(id);
    await onTestConnector(id);
    setTestingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 p-gutter-md sm:p-gutter-xl flex items-center justify-center bg-surface-container-lowest/85 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="w-full max-w-5xl rounded-lg bg-surface-container border border-outline-variant flex flex-col overflow-hidden my-auto max-h-[92vh]"
      >
        {/* Modal Header */}
        <header className="shrink-0 px-gutter-lg py-gutter-md bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 id="modal-title" className="font-headline text-headline-md text-on-surface">
              Datasets &amp; Connectors
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Upload CSV/JSONL datasets, inspect Forge Registry schemas, and test server-side masked connectors.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-gutter-sm rounded bg-surface-container text-on-surface border border-outline-variant hover:bg-surface-container-high cursor-pointer transition-colors duration-100"
          >
            <Icon name="close" className="text-body-md" />
          </button>
        </header>

        {/* Modal 2-Column Body */}
        <div className="flex-1 overflow-y-auto p-gutter-lg grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg bg-surface">
          {/* LEFT COLUMN: Datasets */}
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
              <h3 className="font-headline text-title-md text-on-surface">Datasets</h3>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                <span className="font-code text-code-sm text-secondary tabular-nums">CSV · JSONL · REGISTRY</span>
                <span className="px-gutter-sm py-0.5 rounded-full bg-tertiary-container/60 border border-tertiary/50 font-code text-code-sm text-tertiary whitespace-nowrap">
                  Stack v2 Curated
                </span>
              </div>
            </div>

            {/* Stack v2 Curated Index Callout */}
            <div className="p-gutter-sm rounded-md bg-surface-container border border-tertiary/40 flex flex-col gap-gutter-xs forge-enter">
              <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-sm text-tertiary inline-flex items-center gap-gutter-xs">
                  <Icon name="code_blocks" className="text-body-sm" />
                  <span>Stack v2 Curated · 16 patterns · 7 langs</span>
                </span>
                <span className="font-code text-code-sm text-outline">ts · js · py · go · rs · sql · css</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                <p className="font-code text-code-sm text-on-surface-variant">
                  License: MIT / Apache-2.0 / BSD-3-Clause / ISC · Learned recipes: {learnedRecipesCount}
                </p>
                {onExportRecipesJsonl && (
                  <button
                    type="button"
                    onClick={onExportRecipesJsonl}
                    className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded bg-surface-container-high border border-tertiary/50 text-tertiary hover:bg-tertiary-container forge-transition font-label text-label-sm cursor-pointer whitespace-nowrap"
                  >
                    <Icon name="download" className="text-body-sm" />
                    <span>Export JSONL ({learnedRecipesCount})</span>
                  </button>
                )}
              </div>
            </div>

            {/* External GPU 2B-Model QLoRA Export Kit */}
            <div className="p-gutter-sm rounded-md bg-surface-container border border-secondary/40 flex flex-col gap-gutter-xs forge-enter">
              <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-sm text-secondary inline-flex items-center gap-gutter-xs">
                  <Icon name="model_training" className="text-body-sm" />
                  <span>2B Model Export Kit · External GPU</span>
                </span>
                <span className="font-code text-code-sm text-outline">
                  21 blocks · 28 blueprints · 16 refs
                </span>
              </div>
              <p className="font-code text-code-sm text-on-surface-variant">
                Full 2B training requires a CUDA GPU (12GB+ VRAM). Download the full dataset and QLoRA script to fine-tune locally.
              </p>
              <div className="flex flex-wrap items-center gap-gutter-xs pt-0.5">
                <a
                  href="/api/training/dataset.jsonl"
                  download="forge-training-dataset.jsonl"
                  className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded bg-surface-container-high border border-secondary/50 text-secondary hover:bg-secondary-container forge-transition font-label text-label-sm whitespace-nowrap"
                >
                  <Icon name="download" className="text-body-sm" />
                  <span>Training JSONL ({65 + learnedRecipesCount})</span>
                </a>
                <a
                  href="/api/training/script"
                  download="forge_train_2b_lora.py"
                  className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded bg-surface-container-high border border-primary/50 text-primary hover:bg-primary-container hover:text-white forge-transition font-label text-label-sm whitespace-nowrap"
                >
                  <Icon name="code" className="text-body-sm" />
                  <span>QLoRA Script (.py)</span>
                </a>
              </div>
            </div>

            {/* CSV / JSONL Upload Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void parseAndUploadFile(file);
              }}
              className={`p-gutter-md rounded-md bg-surface-container-low border border-dashed flex flex-col items-center justify-center gap-gutter-sm text-center transition-colors duration-100 ${
                dragging ? 'border-primary bg-surface-container' : 'border-outline'
              }`}
            >
              <span className="w-9 h-9 rounded bg-surface-container-high text-primary flex items-center justify-center">
                <Icon name="upload_file" className="text-headline-md" />
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <p className="font-body text-body-sm text-on-surface">Drop CSV or JSONL dataset here</p>
                <p className="font-code text-code-sm text-outline">UTF-8 · Max 50 MB · Auto schema inference</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.jsonl,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void parseAndUploadFile(file);
                  e.target.value = '';
                }}
              />
              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-gutter-md py-gutter-xs rounded bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright font-label text-label-sm cursor-pointer"
                >
                  Select File
                </button>
                <button
                  type="button"
                  onClick={() => void handleSampleLoad()}
                  className="px-gutter-sm py-gutter-xs rounded bg-surface-container text-outline border border-outline-variant hover:text-on-surface font-label text-label-sm cursor-pointer"
                >
                  Load Sample
                </button>
              </div>
              {uploadStatus && (
                <p className="font-code text-code-sm text-tertiary">{uploadStatus}</p>
              )}
            </div>

            {/* Forge Registry Schema Inspector */}
            <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <label htmlFor="registry-uri" className="font-label text-label-sm text-on-surface uppercase">
                  Forge Registry Schema Inspector
                </label>
                <span className="font-code text-code-sm text-primary tabular-nums">
                  {inspectRows.toLocaleString()} rows
                </span>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <input
                  id="registry-uri"
                  type="text"
                  value={registryUri}
                  onChange={(e) => setRegistryUri(e.target.value)}
                  className="flex-1 min-w-0 px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-code text-code-sm text-on-surface focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleInspect()}
                  disabled={inspecting}
                  className="px-gutter-md py-gutter-xs rounded bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-sm cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {inspecting ? 'Checking…' : 'Inspect'}
                </button>
              </div>

              <div
                className={`p-gutter-sm rounded bg-surface-container-lowest border flex flex-col gap-gutter-xs font-code text-code-sm transition-colors duration-200 ${
                  inspectPulse ? 'border-primary' : 'border-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between text-outline pb-gutter-xs border-b border-outline-variant">
                  <span>COLUMN</span>
                  <span>TYPE</span>
                </div>
                {inspectColumns.map((col) => (
                  <div key={col.name} className="flex items-center justify-between text-on-surface">
                    <span>{col.name}</span>
                    <span
                      className={
                        col.type.startsWith('enum')
                          ? 'text-secondary'
                          : col.type.startsWith('int') || col.type.startsWith('float')
                          ? 'text-primary'
                          : 'text-tertiary'
                      }
                    >
                      {col.type}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Masked Connectors */}
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h3 className="font-headline text-title-md text-on-surface">Connectors (Masked)</h3>
              <button
                type="button"
                onClick={() => setRotateOpen((prev) => !prev)}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container-high text-primary border border-outline-variant hover:border-primary font-label text-label-sm cursor-pointer whitespace-nowrap"
              >
                <Icon name="key" className="text-body-sm" />
                <span>Add / Rotate Secret</span>
              </button>
            </div>

            {rotateOpen && (
              <div className="p-gutter-md rounded-md bg-surface-container-lowest border border-primary/50 flex flex-col gap-gutter-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="modal-env-key" className="font-label text-label-sm text-outline">Env Var Key</label>
                    <input
                      id="modal-env-key"
                      type="text"
                      value={envKey}
                      onChange={(e) => setEnvKey(e.target.value)}
                      className="px-gutter-sm py-gutter-xs rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="modal-env-raw" className="font-label text-label-sm text-outline">Secret Value (optional)</label>
                    <input
                      id="modal-env-raw"
                      type="password"
                      value={envRaw}
                      onChange={(e) => setEnvRaw(e.target.value)}
                      placeholder="Auto-generate if empty"
                      className="px-gutter-sm py-gutter-xs rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                  <span className="font-code text-code-sm text-tertiary">{rotateStatus}</span>
                  <button
                    type="button"
                    onClick={() => void handleSaveSecret()}
                    className="px-gutter-md py-gutter-xs rounded bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-sm cursor-pointer whitespace-nowrap"
                  >
                    Save &amp; Test
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-gutter-sm">
              {connectors.map((conn) => {
                const isTesting = testingId === conn.id;
                const isWarn = conn.status.toLowerCase().includes('masked') && !isTesting;
                return (
                  <article
                    key={conn.id}
                    className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <div className="flex items-center gap-gutter-sm flex-wrap">
                        <h4 className="font-title text-title-sm text-on-surface">{conn.name}</h4>
                        <span
                          className={`font-label text-label-sm tabular-nums ${
                            isWarn ? 'text-secondary' : 'text-tertiary'
                          }`}
                        >
                          {isTesting ? 'Testing…' : conn.status}
                        </span>
                      </div>
                      <p className="font-code text-code-sm text-outline truncate">{conn.detailLine}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleTest(conn.id)}
                      disabled={isTesting}
                      className="shrink-0 px-gutter-sm py-gutter-xs rounded bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary font-label text-label-sm cursor-pointer disabled:opacity-60"
                    >
                      Test
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <footer className="shrink-0 px-gutter-lg py-gutter-md bg-surface-container-low border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs text-outline">
            <Icon name="lock" className="text-body-md text-tertiary" />
            <span className="font-code text-code-sm">
              Secrets masked server-side; client receives redacted masks only.
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-lg py-gutter-xs rounded bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-lg cursor-pointer"
          >
            Done
          </button>
        </footer>
      </section>
    </div>
  );
}
