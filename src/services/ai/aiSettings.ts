export type AiProvider = 'none' | 'vscodeLm' | 'cursorCli';

export type AiEnableProvider = Exclude<AiProvider, 'none'>;

const LEGACY_COPILOT = 'githubCopilot';

export function normalizeAiProvider(raw: unknown): AiProvider {
  if (raw === 'vscodeLm' || raw === LEGACY_COPILOT) return 'vscodeLm';
  if (raw === 'cursorCli') return 'cursorCli';
  return 'none';
}

export function isLegacyProviderValue(raw: unknown): boolean {
  return raw === LEGACY_COPILOT;
}

export function isCursorHost(appName: string | undefined | null): boolean {
  return (appName ?? '').toLowerCase().includes('cursor');
}

export function defaultAiProviderForHost(appName: string | undefined | null): AiEnableProvider {
  return isCursorHost(appName) ? 'cursorCli' : 'vscodeLm';
}

export interface ChatModelInfo {
  id: string;
  name: string;
  vendor: string;
  family: string;
  maxInputTokens?: number;
}

export function pickConfiguredModel(
  models: ChatModelInfo[],
  savedModel: string | undefined | null,
): ChatModelInfo | undefined {
  const saved = savedModel?.trim();
  if (!saved || models.length === 0) return undefined;
  const exact = models.find((model) => model.id === saved);
  if (exact) return exact;
  return models.find((model) => model.name === saved || model.family === saved);
}

export function pickDefaultModel(models: ChatModelInfo[], savedModel: string | undefined | null): ChatModelInfo | undefined {
  const configured = pickConfiguredModel(models, savedModel);
  if (configured) return configured;
  if (models.length === 0) return undefined;
  return models.find((model) => model.vendor === 'copilot') ?? models[0];
}

export function sortModelsForPicker(models: ChatModelInfo[]): ChatModelInfo[] {
  return [...models].sort((left, right) => {
    const leftCopilot = left.vendor === 'copilot' ? 0 : 1;
    const rightCopilot = right.vendor === 'copilot' ? 0 : 1;
    if (leftCopilot !== rightCopilot) return leftCopilot - rightCopilot;
    return (left.name || left.id).localeCompare(right.name || right.id);
  });
}

export function modelLabel(model: ChatModelInfo): string {
  if (model.vendor === 'cursor-cli') {
    return `${model.name || model.family || model.id} · Cursor Agent CLI`;
  }
  const vendor = model.vendor === 'copilot' ? 'GitHub Copilot' : model.vendor;
  return `${model.name || model.family || model.id} · ${vendor}`;
}
