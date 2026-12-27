import { useMemo, useState } from 'react';
import { Icon } from './Icon';
import type { DesignNode, DesignSpec } from '../types/forge';

interface DesignStudioPanelProps {
  design: DesignSpec;
  isBuilding?: boolean;
  onUpdateDesign?: (next: DesignSpec) => void;
  onBuildFromDesign: (spec: DesignSpec) => Promise<void>;
  onRegenerate?: () => void;
}

const LAYER_META: Record<
  DesignNode['layer'],
  { label: string; colorClass: string; borderClass: string; bgClass: string }
> = {
  ui: {
    label: 'UI Screens',
    colorClass: 'text-primary',
    borderClass: 'border-primary/60',
    bgClass: 'bg-primary-container/20',
  },
  api: {
    label: 'API Routes',
    colorClass: 'text-secondary',
    borderClass: 'border-secondary/60',
    bgClass: 'bg-secondary-container/20',
  },
  data: {
    label: 'Data Layer',
    colorClass: 'text-tertiary',
    borderClass: 'border-tertiary/60',
    bgClass: 'bg-tertiary-container/20',
  },
  external: {
    label: 'External Services',
    colorClass: 'text-on-surface-variant',
    borderClass: 'border-outline-variant',
    bgClass: 'bg-surface-container-high',
  },
};

const PALETTE_KEYS: Array<{ key: keyof DesignSpec['palette']; label: string }> = [
  { key: 'surface', label: 'Surface' },
  { key: 'container', label: 'Container' },
  { key: 'primary', label: 'Primary' },
  { key: 'secondary', label: 'Secondary' },
  { key: 'accent', label: 'Accent' },
  { key: 'text', label: 'Text' },
  { key: 'muted', label: 'Muted' },
];

function downloadText(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function designToCssTokens(spec: DesignSpec): string {
  return [
    `/* Forge Design Studio Tokens — ${spec.title} */`,
    ':root {',
    `  --ds-surface: ${spec.palette.surface};`,
    `  --ds-container: ${spec.palette.container};`,
    `  --ds-primary: ${spec.palette.primary};`,
    `  --ds-secondary: ${spec.palette.secondary};`,
    `  --ds-accent: ${spec.palette.accent};`,
    `  --ds-text: ${spec.palette.text};`,
    `  --ds-muted: ${spec.palette.muted};`,
    `  --ds-font-display: "${spec.typography.displayFont}", system-ui, sans-serif;`,
    `  --ds-font-body: "${spec.typography.bodyFont}", system-ui, sans-serif;`,
    `  --ds-font-mono: "${spec.typography.monoFont}", monospace;`,
    `  --ds-radius: ${spec.spacing.radius};`,
    '}',
    '',
  ].join('\n');
}

export function DesignStudioPanel({
  design,
  isBuilding = false,
  onUpdateDesign,
  onBuildFromDesign,
  onRegenerate,
}: DesignStudioPanelProps) {
  const [activeTab, setActiveTab] = useState<'screens' | 'architecture' | 'tokens'>('screens');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    design.architectureNodes[0]?.id || null
  );
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  const groupedNodes = useMemo(() => {
    const layers: Record<DesignNode['layer'], DesignNode[]> = {
      ui: [],
      api: [],
      data: [],
      external: [],
    };
    for (const node of design.architectureNodes) {
      layers[node.layer]?.push(node);
    }
    return layers;
  }, [design.architectureNodes]);

  const selectedNode = useMemo(
    () => design.architectureNodes.find((n) => n.id === selectedNodeId) || null,
    [design.architectureNodes, selectedNodeId]
  );

  const connectedEdges = useMemo(() => {
    if (!selectedNode) return [];
    return design.architectureEdges.filter(
      (e) => e.from === selectedNode.id || e.to === selectedNode.id
    );
  }, [design.architectureEdges, selectedNode]);

  const handlePaletteChange = (key: keyof DesignSpec['palette'], value: string) => {
    if (!onUpdateDesign) return;
    onUpdateDesign({
      ...design,
      palette: {
        ...design.palette,
        [key]: value,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDensityChange = (density: DesignSpec['spacing']['density']) => {
    if (!onUpdateDesign) return;
    onUpdateDesign({
      ...design,
      spacing: {
        ...design.spacing,
        density,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleExportCss = () => {
    downloadText(designToCssTokens(design), `${design.id}-tokens.css`, 'text/css;charset=utf-8');
    setCopiedNotice('Exported CSS');
    setTimeout(() => setCopiedNotice(null), 1800);
  };

  const handleExportJson = () => {
    downloadText(
      JSON.stringify(design, null, 2),
      `${design.id}-design-spec.json`,
      'application/json;charset=utf-8'
    );
    setCopiedNotice('Exported JSON');
    setTimeout(() => setCopiedNotice(null), 1800);
  };

  return (
    <section
      aria-label="Design Studio"
      className="forge-enter rounded-xl bg-surface-container-low border border-outline-variant overflow-hidden flex flex-col"
    >
      {/* Header */}
      <header className="px-gutter-md py-gutter-sm bg-surface-container border-b border-outline-variant/70 flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <span className="w-7 h-7 rounded-md bg-secondary-container/60 border border-secondary/50 text-secondary flex items-center justify-center shrink-0">
            <Icon name="palette" className="text-body-md" />
          </span>
          <div className="min-w-0">
            <h2 className="font-headline text-title-md text-on-surface truncate">{design.title}</h2>
            <p className="font-code text-code-sm text-outline truncate">
              {design.mood} · {design.screens.length} screens · {design.architectureNodes.length} nodes
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
          {copiedNotice && (
            <span className="font-code text-code-sm text-tertiary mr-1">{copiedNotice}</span>
          )}
          <button
            type="button"
            onClick={handleExportCss}
            className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-md bg-surface-container-high text-on-surface-variant border border-outline-variant hover:text-on-surface hover:border-secondary forge-transition font-label text-label-sm cursor-pointer"
          >
            <Icon name="css" className="text-body-sm" />
            <span>CSS</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-md bg-surface-container-high text-on-surface-variant border border-outline-variant hover:text-on-surface hover:border-secondary forge-transition font-label text-label-sm cursor-pointer"
          >
            <Icon name="data_object" className="text-body-sm" />
            <span>JSON</span>
          </button>
          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              className="p-1.5 rounded-md bg-surface-container-high text-outline border border-outline-variant hover:text-on-surface hover:border-primary forge-transition cursor-pointer"
              aria-label="Regenerate design"
            >
              <Icon name="refresh" className="text-body-sm" />
            </button>
          )}
          <button
            type="button"
            onClick={() => void onBuildFromDesign(design)}
            disabled={isBuilding}
            className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-white forge-transition font-label text-label-sm cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Icon name="bolt" className="text-body-sm" />
            <span>{isBuilding ? 'Building…' : 'Build This Design'}</span>
          </button>
        </div>
      </header>

      {/* Sub-navigation Tabs */}
      <div className="px-gutter-md py-gutter-xs bg-surface-container-lowest border-b border-outline-variant/60 flex items-center justify-between gap-gutter-sm">
        <div role="tablist" aria-label="Design studio view" className="inline-flex gap-1">
          {(
            [
              { id: 'screens', label: 'Screen Mockups', icon: 'web' },
              { id: 'architecture', label: 'System Map', icon: 'account_tree' },
              { id: 'tokens', label: 'Design System', icon: 'tune' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded-md font-label text-label-sm cursor-pointer forge-transition ${
                activeTab === tab.id
                  ? 'bg-surface-container-high text-primary'
                  : 'text-outline hover:text-on-surface'
              }`}
            >
              <Icon name={tab.icon} className="text-body-sm" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Mini inline swatch preview */}
        <div className="hidden sm:flex items-center gap-1">
          {(['surface', 'container', 'primary', 'secondary', 'accent'] as const).map((k) => (
            <span
              key={k}
              title={`${k}: ${design.palette[k]}`}
              className="w-4 h-4 rounded-sm border border-outline-variant/70"
              style={{ backgroundColor: design.palette[k] }}
            />
          ))}
        </div>
      </div>

      {/* Tab Body */}
      <div className="p-gutter-md flex flex-col gap-gutter-md">
        {activeTab === 'screens' && (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-gutter-md items-start">
            {design.screens.map((screen) => {
              const isMobile = screen.viewport === 'mobile';
              return (
                <article
                  key={screen.id}
                  className={`rounded-lg bg-surface-container border border-outline-variant overflow-hidden flex flex-col ${
                    isMobile ? 'lg:col-span-1 max-w-[340px] w-full mx-auto' : 'w-full'
                  }`}
                >
                  <div className="px-gutter-sm py-1.5 bg-surface-container-high border-b border-outline-variant/70 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface truncate">
                      <Icon
                        name={isMobile ? 'smartphone' : 'desktop_windows'}
                        className="text-body-sm text-secondary"
                      />
                      <span className="truncate">{screen.title}</span>
                    </span>
                    <span className="font-code text-code-sm text-outline shrink-0">
                      {isMobile ? '390px' : '1280px'}
                    </span>
                  </div>
                  <iframe
                    key={`${design.id}-${screen.id}`}
                    title={`${screen.title} design mockup`}
                    sandbox="allow-scripts"
                    srcDoc={screen.html}
                    className={`w-full border-0 bg-surface-container-lowest ${
                      isMobile ? 'h-[420px]' : 'h-[420px]'
                    }`}
                  />
                  <p className="px-gutter-sm py-1.5 border-t border-outline-variant/60 font-body text-body-sm text-on-surface-variant">
                    {screen.summary}
                  </p>
                </article>
              );
            })}
          </div>
        )}

        {activeTab === 'architecture' && (
          <div className="flex flex-col gap-gutter-md">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-sm">
              {(['ui', 'api', 'data', 'external'] as const).map((layer) => {
                const meta = LAYER_META[layer];
                const nodes = groupedNodes[layer];
                return (
                  <div
                    key={layer}
                    className="rounded-lg bg-surface-container border border-outline-variant/80 p-gutter-sm flex flex-col gap-gutter-xs"
                  >
                    <div className="flex items-center justify-between pb-1 border-b border-outline-variant/60">
                      <span className={`font-label text-label-sm ${meta.colorClass}`}>
                        {meta.label}
                      </span>
                      <span className="font-code text-code-sm text-outline tabular-nums">
                        {nodes.length}
                      </span>
                    </div>
                    {nodes.length === 0 ? (
                      <p className="font-code text-code-sm text-outline/60 py-2">—</p>
                    ) : (
                      nodes.map((node) => {
                        const active = selectedNodeId === node.id;
                        return (
                          <button
                            key={node.id}
                            type="button"
                            onClick={() => setSelectedNodeId(node.id)}
                            className={`text-left p-gutter-sm rounded-md border forge-transition cursor-pointer flex flex-col gap-0.5 ${
                              active
                                ? `${meta.bgClass} ${meta.borderClass} text-on-surface`
                                : 'bg-surface-container-lowest border-outline-variant/70 text-on-surface-variant hover:text-on-surface hover:border-outline'
                            }`}
                          >
                            <span className="font-headline text-title-sm text-on-surface">
                              {node.label}
                            </span>
                            <span className="font-body text-body-sm text-on-surface-variant line-clamp-2">
                              {node.detail}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                );
              })}
            </div>

            {/* Selected Node Connection Inspector */}
            {selectedNode && (
              <div className="p-gutter-md rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-gutter-xs forge-enter">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`font-label text-label-sm ${LAYER_META[selectedNode.layer].colorClass}`}>
                      {LAYER_META[selectedNode.layer].label}
                    </span>
                    <span className="font-headline text-title-sm text-on-surface">
                      {selectedNode.label}
                    </span>
                  </div>
                  <span className="font-code text-code-sm text-outline">id: {selectedNode.id}</span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">{selectedNode.detail}</p>
                {connectedEdges.length > 0 && (
                  <div className="pt-2 border-t border-outline-variant/60 flex flex-wrap gap-gutter-xs">
                    {connectedEdges.map((edge, idx) => (
                      <span
                        key={`${edge.from}-${edge.to}-${idx}`}
                        className="px-2 py-0.5 rounded bg-surface-container border border-outline-variant font-code text-code-sm text-on-surface"
                      >
                        {edge.from} → {edge.to}: <span className="text-secondary">{edge.label}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Complete Data-Flow Edge Table */}
            {design.architectureEdges.length > 0 && (
              <div className="rounded-lg bg-surface-container-lowest border border-outline-variant overflow-hidden">
                <div className="px-gutter-sm py-1.5 bg-surface-container border-b border-outline-variant font-label text-label-sm text-outline">
                  System Data Flows ({design.architectureEdges.length})
                </div>
                <div className="divide-y divide-outline-variant/50 font-code text-code-sm">
                  {design.architectureEdges.map((edge, i) => (
                    <div key={i} className="px-gutter-sm py-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-on-surface">
                        {edge.from} <span className="text-primary">→</span> {edge.to}
                      </span>
                      <span className="text-on-surface-variant">{edge.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'tokens' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
            {/* Palette Editor */}
            <div className="p-gutter-md rounded-lg bg-surface-container border border-outline-variant flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-title-sm text-on-surface">Color Palette</h3>
                <span className="font-code text-code-sm text-outline">Live editable</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                {PALETTE_KEYS.map(({ key, label }) => {
                  const val = design.palette[key];
                  return (
                    <label
                      key={key}
                      className="flex items-center gap-2 p-2 rounded-md bg-surface-container-lowest border border-outline-variant/80"
                    >
                      <input
                        type="color"
                        value={val}
                        disabled={!onUpdateDesign}
                        onChange={(e) => handlePaletteChange(key, e.target.value)}
                        className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="block font-label text-label-sm text-on-surface">{label}</span>
                        <span className="block font-code text-code-sm text-outline">{val}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Typography & Spacing + Component Specimen */}
            <div className="p-gutter-md rounded-lg bg-surface-container border border-outline-variant flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-sm text-on-surface">Typography &amp; Rhythm</h3>
                <div className="grid grid-cols-3 gap-gutter-xs font-code text-code-sm">
                  <div className="p-2 rounded bg-surface-container-lowest border border-outline-variant/70">
                    <span className="block text-outline">Display</span>
                    <span className="text-on-surface truncate block">{design.typography.displayFont}</span>
                  </div>
                  <div className="p-2 rounded bg-surface-container-lowest border border-outline-variant/70">
                    <span className="block text-outline">Body</span>
                    <span className="text-on-surface truncate block">{design.typography.bodyFont}</span>
                  </div>
                  <div className="p-2 rounded bg-surface-container-lowest border border-outline-variant/70">
                    <span className="block text-outline">Radius</span>
                    <span className="text-on-surface truncate block">{design.spacing.radius}</span>
                  </div>
                </div>

                {onUpdateDesign && (
                  <div className="flex items-center gap-1 pt-1">
                    <span className="font-label text-label-sm text-outline mr-2">Density:</span>
                    {(['compact', 'balanced', 'airy'] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleDensityChange(d)}
                        className={`px-2 py-0.5 rounded font-label text-label-sm border cursor-pointer forge-transition ${
                          design.spacing.density === d
                            ? 'bg-primary-container/30 text-primary border-primary/60'
                            : 'bg-surface-container-lowest text-outline border-outline-variant hover:text-on-surface'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Token Specimen Card */}
              <div
                className="p-gutter-md rounded-lg border flex flex-col gap-3"
                style={{
                  backgroundColor: design.palette.surface,
                  borderColor: design.palette.container,
                  color: design.palette.text,
                  borderRadius: design.spacing.radius,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-headline text-title-md">{design.title}</span>
                  <span
                    className="px-2 py-0.5 font-code text-code-sm rounded"
                    style={{
                      backgroundColor: design.palette.container,
                      color: design.palette.accent,
                    }}
                  >
                    Live Token Preview
                  </span>
                </div>
                <p className="font-body text-body-sm" style={{ color: design.palette.muted }}>
                  Buttons, cards, and inputs inherit your live palette tokens before generating the full React codebase.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="px-3 py-1.5 font-label text-label-sm"
                    style={{
                      backgroundColor: design.palette.primary,
                      color: design.palette.surface,
                      borderRadius: design.spacing.radius,
                    }}
                  >
                    Primary Action
                  </span>
                  <span
                    className="px-3 py-1.5 font-label text-label-sm border"
                    style={{
                      backgroundColor: design.palette.container,
                      borderColor: design.palette.secondary,
                      color: design.palette.secondary,
                      borderRadius: design.spacing.radius,
                    }}
                  >
                    Secondary
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
