export type RoutePath = '/' | '/workspace' | '/playground';export type PromptMode = 'design' | 'plan' | 'build';

export interface AiStatus {
  configured: boolean;
  model: string;
  message: string;
}

export interface DesignNode {
  id: string;
  label: string;
  layer: 'ui' | 'api' | 'data' | 'external';
  detail: string;
}

export interface DesignEdge {
  from: string;
  to: string;
  label: string;
}

export interface DesignScreen {
  id: string;
  title: string;
  viewport: 'desktop' | 'mobile';
  summary: string;
  html: string;
}

export interface DesignSpec {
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
  architectureNodes: DesignNode[];
  architectureEdges: DesignEdge[];
  screens: DesignScreen[];
  source: 'ai' | 'user';
  createdAt: string;
  updatedAt: string;
}

export interface PersistedBuildSummary {
  id: string;
  designId?: string;
  prompt: string;
  domain: string;
  domainTitle: string;
  summary: string;
  fileCount: number;
  routes: string[];
  source: 'ai' | 'offline-template';
  sizeKb: number;
  createdAt: string;
}

export type PresetId = 'motion' | 'security' | 'seo';

export type EngineId = 'forge-v1' | 'rule-planner';

export interface FilePlanItem {
  path: string;
  delta: string;
  tone: 'add' | 'mod';
}

export interface Blueprint {
  architecture: string;
  designSystem: string;
  filePlan: FilePlanItem[];
  dbSchema: string[];
  routeScope: string;
}

export interface ThinkingTrace {
  durationSec: string;
  steps: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  timestamp: string;
  text: string;
  thinking?: ThinkingTrace;
  fileChips?: FilePlanItem[];
}

export interface PlanTask {
  id: string;
  label: string;
  status: 'Verified' | 'Building' | 'Todo' | 'Blocked';
}

export interface ConnectorRecord {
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

export interface DatasetColumn {
  name: string;
  type: string;
}

export interface DatasetRecord {
  id: string;
  name: string;
  source: 'JSONL' | 'CSV' | 'Registry';
  rows: number;
  summary: string;
  uri?: string;
  columns: DatasetColumn[];
  uploadedAt: string;
}

export interface NetworkEntry {
  id: string;
  method: string;
  url: string;
  status: number;
  latencyMs: number;
  payloadPreview: string;
  timestamp: string;
  attempt?: number;
}

export interface ConsoleEntry {
  id: string;
  source: string;
  tone: 'tertiary' | 'secondary' | 'primary' | 'error';
  message: string;
  timestamp: string;
}

export interface CooldownState {
  active: boolean;
  retryAfterSec: number;
  attempt: number;
  payload: string;
}

export interface QaCheckItem {
  id: string;
  label: string;
  status: 'PASS' | 'WARN' | 'FAIL' | 'RUNNING';
  detail: string;
}

export interface PlaygroundRun {
  id: string;
  methodPath: string;
  statusLabel: string;
  tone: 'tertiary' | 'secondary' | 'error';
}

export interface WorkspaceFile {
  path: string;
  name: string;
  langBadge: string;
  langColor: 'primary' | 'secondary' | 'tertiary' | 'outline';
  content: string;
}

export interface DiffPatch {
  filePath: string;
  header: string;
  lines: Array<{
    type: 'context' | 'del' | 'add';
    text: string;
  }>;
  appliedContent: string;
  resolved: boolean;
}

export interface ServerLogLine {
  id: string;
  text: string;
  tone?: 'default' | 'tertiary' | 'secondary' | 'error';
}

export interface TerminalEntry {
  id: string;
  cmd: string;
  output?: string;
  exitCode: number;
}

export interface StreamThinkingStep {
  step: number;
  text: string;
  done: boolean;
}

export interface BuildStreamState {
  active: boolean;
  phase: 'idle' | 'thinking' | 'streaming' | 'done' | 'error';
  steps: StreamThinkingStep[];
  activeFile: string | null;
  completedFiles: string[];
  bundleId: string | null;
  chunksReceived: number;
}

export interface ParsedPromptIntent {
  domain: string;
  domainTitle: string;
  features: string[];
  pageCount: number;
  needsAuth: boolean;
  needsDb: boolean;
  needsStreaming: boolean;
  complexity: 'low' | 'medium' | 'high';
}

export interface ScoredComponentDecision {
  id: string;
  name: string;
  category: 'ui' | 'api' | 'data';
  score: number;
  reason: string;
  routes: string[];
  sqlTables: string[];
  dependencies: string[];
}

export interface CorpusMatchSummary {
  id: string;
  title: string;
  domain: string;
  score: number;
  matchedKeywords: string[];
}

export interface StackV2RefSummary {
  id: string;
  source: 'stack-v2-curated';
  lang: string;
  license: string;
  tags: string[];
  snippet: string;
}

export interface LearnedRecipe {
  id: string;
  prompt: string;
  domain: string;
  components: string[];
  routes: string[];
  files: string[];
  createdAt: string;
}

export interface LearnedRecipeMatchSummary {
  id: string;
  prompt: string;
  domain: string;
  score: number;
  matchedTerms: string[];
}

export interface PlanDecision {
  intent: ParsedPromptIntent;
  chosen: ScoredComponentDecision[];
  alternatives: ScoredComponentDecision[];
  dependencies: string[];
  totalScore: number;
  corpusMatches?: CorpusMatchSummary[];
  stackV2Refs?: StackV2RefSummary[];
  learnedRecipeMatch?: LearnedRecipeMatchSummary | null;
  synonymHits?: string[];
}

export interface BuildResultManifest {
  bundleId: string;
  domain: string;
  domainTitle: string;
  complexity: 'low' | 'medium' | 'high';
  pageCount: number;
  chosenComponents: ScoredComponentDecision[];
  alternatives: ScoredComponentDecision[];
  dependencies: string[];
  routes: string[];
  fileCount: number;
  sqlTables: string[];
  sqlRows: number;
  qaStatus: string;
  entryHtml: string;
  sizeKb: number;
  zipUrl: string;
  bundleUrl: string;
  corpusCount?: number;
  corpusMatchTitle?: string;
  stackV2Refs?: StackV2RefSummary[];
}

export type PromptMode = 'design' | 'plan' | 'build';

export interface AiStatus {
  configured: boolean;
  model: string;
  message: string;
}

export interface DesignNode {
  id: string;
  label: string;
  layer: 'ui' | 'api' | 'data' | 'external';
  detail: string;
}

export interface DesignEdge {
  from: string;
  to: string;
  label: string;
}

export interface DesignScreen {
  id: string;
  title: string;
  viewport: 'desktop' | 'mobile';
  summary: string;
  html: string;
}

export interface DesignSpec {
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
  architectureNodes: DesignNode[];
  architectureEdges: DesignEdge[];
  screens: DesignScreen[];
  source: 'ai' | 'user';
  createdAt: string;
  updatedAt: string;
}

export interface PersistedBuildSummary {
  id: string;
  designId?: string;
  prompt: string;
  domain: string;
  domainTitle: string;
  summary: string;
  fileCount: number;
  routes: string[];
  source: 'ai' | 'offline-template';
  sizeKb: number;
  createdAt: string;
}



