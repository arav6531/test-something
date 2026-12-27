// ---------------------------------------------------------------------------
// Forge Atomic Server-Side Persistent Store (No Raw Secrets Stored!)
// Writes atomically via temp file + rename so state survives restarts cleanly.
// Strict erasable TypeScript syntax for Node 22 native TS & tsx compatibility.
// ---------------------------------------------------------------------------
import fs from 'node:fs';
import path from 'node:path';
import type { LearnedRecipe } from './learnedRecipes.ts';

export interface StoredDesignNode {
  id: string;
  label: string;
  layer: 'ui' | 'api' | 'data' | 'external';
  detail: string;
}

export interface StoredDesignEdge {
  from: string;
  to: string;
  label: string;
}

export interface StoredDesignScreen {
  id: string;
  title: string;
  viewport: 'desktop' | 'mobile';
  summary: string;
  html: string;
}

export interface StoredDesignSpec {
  id: string;
  prompt: string;
  title: string;
  mood: string;
  palette: {
    surface: string;
    container: string;
    primary: string;
    secondary: string;
    accent: string;
    text: string;
    muted: string;
  };
  typography: {
    displayFont: string;
    bodyFont: string;
    monoFont: string;
  };
  spacing: {
    radius: string;
    density: 'compact' | 'balanced' | 'airy';
  };
  architectureNodes: StoredDesignNode[];
  architectureEdges: StoredDesignEdge[];
  screens: StoredDesignScreen[];
  source: 'ai' | 'user';
  createdAt: string;
  updatedAt: string;
}

export interface StoredBuildRecord {
  id: string;
  designId?: string;
  prompt: string;
  domain: string;
  domainTitle: string;
  summary: string;
  files: Array<{ path: string; content: string }>;
  routes: string[];
  sqlTables: string[];
  source: 'ai' | 'offline-template';
  sizeKb: number;
  createdAt: string;
}

export interface StoredConnectorMeta {
  id: string;
  name: string;
  kind: 'server' | 'vault' | 'postgres' | 'oauth' | 'custom';
  keyName: string;
  maskedPreview: string;
  detailLine: string;
  status: string;
  latencyMs: number | null;
  updatedAt: string;
}

export interface StoredDatasetMeta {
  id: string;
  name: string;
  source: 'JSONL' | 'CSV' | 'Registry';
  rows: number;
  summary: string;
  uri?: string;
  columns: Array<{ name: string; type: string }>;
  uploadedAt: string;
}

export interface ForgePersistedState {
  version: number;
  designs: StoredDesignSpec[];
  builds: StoredBuildRecord[];
  recipes: LearnedRecipe[];
  connectors: StoredConnectorMeta[];
  datasets: StoredDatasetMeta[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'forge-store.json');

const EMPTY_STATE: ForgePersistedState = {
  version: 1,
  designs: [],
  builds: [],
  recipes: [],
  connectors: [],
  datasets: [],
};

let cache: ForgePersistedState | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadStore(): ForgePersistedState {
  if (cache) return cache;
  try {
    ensureDir();
    if (!fs.existsSync(STORE_PATH)) {
      cache = structuredClone(EMPTY_STATE);
      return cache;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<ForgePersistedState>;
    cache = {
      version: 1,
      designs: Array.isArray(parsed.designs) ? parsed.designs.slice(0, 40) : [],
      builds: Array.isArray(parsed.builds) ? parsed.builds.slice(0, 40) : [],
      recipes: Array.isArray(parsed.recipes) ? parsed.recipes.slice(0, 100) : [],
      connectors: Array.isArray(parsed.connectors) ? parsed.connectors.slice(0, 30) : [],
      datasets: Array.isArray(parsed.datasets) ? parsed.datasets.slice(0, 40) : [],
    };
    return cache;
  } catch {
    cache = structuredClone(EMPTY_STATE);
    return cache;
  }
}

export function flushStore(): boolean {
  try {
    ensureDir();
    const state = loadStore();
    const tmpPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
    return true;
  } catch {
    return false;
  }
}

export function reloadStoreFromDisk(): ForgePersistedState {
  cache = null;
  return loadStore();
}

export function saveDesignSpec(spec: StoredDesignSpec): StoredDesignSpec {
  const state = loadStore();
  const idx = state.designs.findIndex((d) => d.id === spec.id);
  if (idx >= 0) {
    state.designs[idx] = spec;
  } else {
    state.designs.unshift(spec);
    state.designs = state.designs.slice(0, 40);
  }
  flushStore();
  return spec;
}

export function listDesignSpecs(): StoredDesignSpec[] {
  return loadStore().designs;
}

export function getDesignSpec(id: string): StoredDesignSpec | undefined {
  return loadStore().designs.find((d) => d.id === id);
}

export function saveBuildRecord(record: StoredBuildRecord): StoredBuildRecord {
  const state = loadStore();
  const idx = state.builds.findIndex((b) => b.id === record.id);
  if (idx >= 0) {
    state.builds[idx] = record;
  } else {
    state.builds.unshift(record);
    state.builds = state.builds.slice(0, 40);
  }
  flushStore();
  return record;
}

export function listBuildRecords(): StoredBuildRecord[] {
  return loadStore().builds;
}

export function getBuildRecord(id: string): StoredBuildRecord | undefined {
  return loadStore().builds.find((b) => b.id === id);
}

export function saveRecipesToStore(recipes: LearnedRecipe[]): void {
  const state = loadStore();
  state.recipes = recipes.slice(0, 100);
  flushStore();
}

export function saveConnectorMetaToStore(connectors: StoredConnectorMeta[]): void {
  const state = loadStore();
  state.connectors = connectors.slice(0, 30);
  flushStore();
}

export function saveDatasetsToStore(datasets: StoredDatasetMeta[]): void {
  const state = loadStore();
  state.datasets = datasets.slice(0, 40);
  flushStore();
}

export function getStoreInfo() {
  const state = loadStore();
  return {
    persisted: fs.existsSync(STORE_PATH),
    designs: state.designs.length,
    builds: state.builds.length,
    recipes: state.recipes.length,
    connectors: state.connectors.length,
    datasets: state.datasets.length,
  };
}
