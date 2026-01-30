export type ModelId = "gpt-4o" | "gpt-4o-mini" | "gpt-4.1" | "gpt-4.1-mini";

export type DetailLevel = "high" | "low";

export interface ModelPricing {
  id: ModelId;
  label: string;
  description: string;
  inputCostPerMillion: number;
  outputCostPerMillion: number;
  highDetailTokensPerTile: number;
  lowDetailTokensPerTile: number;
  tileSize: number;
}

export const MODEL_PRICING: Record<ModelId, ModelPricing> = {
  "gpt-4o": {
    id: "gpt-4o",
    label: "GPT-4o",
    description: "Flagship model for multimodal prompts",
    inputCostPerMillion: 5,
    outputCostPerMillion: 15,
    highDetailTokensPerTile: 85,
    lowDetailTokensPerTile: 42,
    tileSize: 512,
  },
  "gpt-4o-mini": {
    id: "gpt-4o-mini",
    label: "GPT-4o mini",
    description: "Fast + affordable multimodal model",
    inputCostPerMillion: 0.15,
    outputCostPerMillion: 0.6,
    highDetailTokensPerTile: 85,
    lowDetailTokensPerTile: 42,
    tileSize: 512,
  },
  "gpt-4.1": {
    id: "gpt-4.1",
    label: "GPT-4.1",
    description: "Reasoning-focused model",
    inputCostPerMillion: 15,
    outputCostPerMillion: 60,
    highDetailTokensPerTile: 85,
    lowDetailTokensPerTile: 42,
    tileSize: 512,
  },
  "gpt-4.1-mini": {
    id: "gpt-4.1-mini",
    label: "GPT-4.1 mini",
    description: "Low latency generalist",
    inputCostPerMillion: 2,
    outputCostPerMillion: 8,
    highDetailTokensPerTile: 85,
    lowDetailTokensPerTile: 42,
    tileSize: 512,
  },
};

export const DEFAULT_MODEL_ID: ModelId = "gpt-4o-mini";

export function costForTokens(tokens: number, ratePerMillion: number): number {
  return (tokens / 1_000_000) * ratePerMillion;
}

export function tokensForImage(
  width: number,
  height: number,
  pricing: ModelPricing,
  detail: DetailLevel
): { tiles: number; tokens: number } {
  const tilesAcross = Math.ceil(width / pricing.tileSize);
  const tilesDown = Math.ceil(height / pricing.tileSize);
  const tiles = tilesAcross * tilesDown;
  const perTile =
    detail === "high" ? pricing.highDetailTokensPerTile : pricing.lowDetailTokensPerTile;
  return { tiles, tokens: tiles * perTile };
}
