export type ModelCategory = "flagship" | "previous-gen" | "fine-tuning";

export type ModelId =
  | "gpt-5.2"
  | "gpt-5.2-pro"
  | "gpt-5-mini"
  | "gpt-4o"
  | "gpt-4o-mini"
  | "gpt-4.1"
  | "gpt-4.1-mini"
  | "gpt-4.1-nano";

export type DetailLevel = "high" | "low";

export interface ModelPricing {
  id: ModelId;
  label: string;
  description: string;
  category: ModelCategory;
  inputCostPerMillion: number;
  outputCostPerMillion: number;
  cachedInputCostPerMillion?: number;
  highDetailTokensPerTile: number;
  lowDetailTokensPerTile: number;
  tileSize: number;
}

const SHARED_VISION = { highDetailTokensPerTile: 85, lowDetailTokensPerTile: 42, tileSize: 512 };

export const MODEL_CATEGORY_ORDER: ModelCategory[] = [
  "flagship",
  "previous-gen",
  "fine-tuning",
];

export const MODEL_CATEGORY_METADATA: Record<
  ModelCategory,
  { label: string; description: string }
> = {
  flagship: {
    label: "Flagship",
    description: "GPT-5 family designed for complex, multi-step problems",
  },
  "previous-gen": {
    label: "Previous gen",
    description: "Reliable GPT-4o tiers for cost-sensitive workflows",
  },
  "fine-tuning": {
    label: "Fine-tuning",
    description: "GPT-4.1 variants optimized for customization",
  },
};

export const MODEL_PRICING: Record<ModelId, ModelPricing> = {
  "gpt-5.2": {
    id: "gpt-5.2",
    label: "GPT-5.2",
    description: "Best-in-class coding & agentic reasoning",
    category: "flagship",
    inputCostPerMillion: 1.75,
    cachedInputCostPerMillion: 0.175,
    outputCostPerMillion: 14,
    ...SHARED_VISION,
  },
  "gpt-5.2-pro": {
    id: "gpt-5.2-pro",
    label: "GPT-5.2 pro",
    description: "Highest precision flagship model",
    category: "flagship",
    inputCostPerMillion: 21,
    outputCostPerMillion: 168,
    ...SHARED_VISION,
  },
  "gpt-5-mini": {
    id: "gpt-5-mini",
    label: "GPT-5 mini",
    description: "Fast, lower-cost GPT-5 variant",
    category: "flagship",
    inputCostPerMillion: 0.25,
    cachedInputCostPerMillion: 0.025,
    outputCostPerMillion: 2,
    ...SHARED_VISION,
  },
  "gpt-4o": {
    id: "gpt-4o",
    label: "GPT-4o",
    description: "2024 flagship multimodal model",
    category: "previous-gen",
    inputCostPerMillion: 5,
    outputCostPerMillion: 15,
    ...SHARED_VISION,
  },
  "gpt-4o-mini": {
    id: "gpt-4o-mini",
    label: "GPT-4o mini",
    description: "Efficient multimodal model",
    category: "previous-gen",
    inputCostPerMillion: 0.15,
    outputCostPerMillion: 0.6,
    ...SHARED_VISION,
  },
  "gpt-4.1": {
    id: "gpt-4.1",
    label: "GPT-4.1",
    description: "Fine-tunable reasoning model",
    category: "fine-tuning",
    inputCostPerMillion: 3,
    cachedInputCostPerMillion: 0.75,
    outputCostPerMillion: 12,
    ...SHARED_VISION,
  },
  "gpt-4.1-mini": {
    id: "gpt-4.1-mini",
    label: "GPT-4.1 mini",
    description: "Fine-tuning friendly mini model",
    category: "fine-tuning",
    inputCostPerMillion: 0.8,
    cachedInputCostPerMillion: 0.2,
    outputCostPerMillion: 3.2,
    ...SHARED_VISION,
  },
  "gpt-4.1-nano": {
    id: "gpt-4.1-nano",
    label: "GPT-4.1 nano",
    description: "Smallest fine-tunable tier",
    category: "fine-tuning",
    inputCostPerMillion: 0.2,
    cachedInputCostPerMillion: 0.05,
    outputCostPerMillion: 0.8,
    ...SHARED_VISION,
  },
};

export const DEFAULT_MODEL_ID: ModelId = "gpt-5-mini";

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

export interface PricingMetric {
  label: string;
  value: string;
  note?: string;
}

export interface PricingEntry {
  name: string;
  description?: string;
  metrics: PricingMetric[];
  media?: string;
  note?: string;
}

export interface PricingSection {
  id: string;
  title: string;
  subtitle?: string;
  entries: PricingEntry[];
}

export const PRICING_SECTIONS: PricingSection[] = [
  {
    id: "flagship",
    title: "Flagship models",
    subtitle:
      "Frontier GPT-5 family tiers designed for complex, multi-step reasoning before returning results.",
    entries: [
      {
        name: "GPT-5.2",
        description: "Best model for coding and agentic tasks across industries",
        media: "text",
        metrics: [
          { label: "Input", value: "$1.750 / 1M tokens" },
          { label: "Cached input", value: "$0.175 / 1M tokens" },
          { label: "Output", value: "$14.000 / 1M tokens" },
        ],
      },
      {
        name: "GPT-5.2 pro",
        description: "The smartest and most precise model",
        media: "text",
        metrics: [
          { label: "Input", value: "$21.00 / 1M tokens" },
          { label: "Cached input", value: "-" },
          { label: "Output", value: "$168.00 / 1M tokens" },
        ],
      },
      {
        name: "GPT-5 mini",
        description: "Faster, cheaper version of GPT-5 for well-defined tasks",
        media: "text",
        metrics: [
          { label: "Input", value: "$0.250 / 1M tokens" },
          { label: "Cached input", value: "$0.025 / 1M tokens" },
          { label: "Output", value: "$2.000 / 1M tokens" },
        ],
      },
    ],
  },
  {
    id: "fine-tuning",
    title: "Fine-tuning",
    subtitle: "Customize GPT-4.1 family models or o4-mini for domain-specific use cases.",
    entries: [
      {
        name: "GPT-4.1",
        description: "Fine-tuning price",
        metrics: [
          { label: "Input", value: "$3.00 / 1M tokens" },
          { label: "Cached input", value: "$0.75 / 1M tokens" },
          { label: "Output", value: "$12.00 / 1M tokens" },
          { label: "Training", value: "$25.00 / 1M tokens" },
        ],
      },
      {
        name: "GPT-4.1 mini",
        description: "Fine-tuning price",
        metrics: [
          { label: "Input", value: "$0.80 / 1M tokens" },
          { label: "Cached input", value: "$0.20 / 1M tokens" },
          { label: "Output", value: "$3.20 / 1M tokens" },
          { label: "Training", value: "$5.00 / 1M tokens" },
        ],
      },
      {
        name: "GPT-4.1 nano",
        description: "Fine-tuning price",
        metrics: [
          { label: "Input", value: "$0.20 / 1M tokens" },
          { label: "Cached input", value: "$0.05 / 1M tokens" },
          { label: "Output", value: "$0.80 / 1M tokens" },
          { label: "Training", value: "$1.50 / 1M tokens" },
        ],
      },
      {
        name: "o4-mini",
        description: "Reinforcement fine-tuning price",
        metrics: [
          { label: "Input", value: "$4.00 / 1M tokens" },
          { label: "Cached input", value: "$1.00 / 1M tokens" },
          { label: "Output", value: "$16.00 / 1M tokens" },
          { label: "Training", value: "$100.00 / training hour" },
        ],
      },
    ],
  },
  {
    id: "realtime",
    title: "Realtime API",
    subtitle: "Low-latency multimodal experiences with speech-to-speech and streaming outputs.",
    entries: [
      {
        name: "gpt-realtime (text)",
        metrics: [
          { label: "Input", value: "$4.00 / 1M tokens" },
          { label: "Cached input", value: "$0.40 / 1M tokens" },
          { label: "Output", value: "$16.00 / 1M tokens" },
        ],
      },
      {
        name: "gpt-realtime-mini (text)",
        metrics: [
          { label: "Input", value: "$0.60 / 1M tokens" },
          { label: "Cached input", value: "$0.06 / 1M tokens" },
          { label: "Output", value: "$2.40 / 1M tokens" },
        ],
      },
      {
        name: "gpt-realtime (audio)",
        metrics: [
          { label: "Input", value: "$32.00 / 1M tokens" },
          { label: "Cached input", value: "$0.40 / 1M tokens" },
          { label: "Output", value: "$64.00 / 1M tokens" },
        ],
      },
      {
        name: "gpt-realtime-mini (audio)",
        metrics: [
          { label: "Input", value: "$10.00 / 1M tokens" },
          { label: "Cached input", value: "$0.30 / 1M tokens" },
          { label: "Output", value: "$20.00 / 1M tokens" },
        ],
      },
      {
        name: "gpt-realtime (image)",
        metrics: [
          { label: "Input", value: "$5.00 / 1M tokens" },
          { label: "Cached input", value: "$0.50 / 1M tokens" },
          { label: "Output", value: "-" },
        ],
      },
      {
        name: "gpt-realtime-mini (image)",
        metrics: [
          { label: "Input", value: "$0.80 / 1M tokens" },
          { label: "Cached input", value: "$0.08 / 1M tokens" },
          { label: "Output", value: "-" },
        ],
      },
    ],
  },
  {
    id: "sora",
    title: "Sora video API",
    subtitle: "Rich, dynamic video generation tiers.",
    entries: [
      {
        name: "sora-2",
        description: "Portrait 720x1280, Landscape 1280x720",
        media: "video",
        metrics: [{ label: "Price per second", value: "$0.10" }],
      },
      {
        name: "sora-2-pro",
        description: "Portrait 720x1280, Landscape 1280x720",
        media: "video",
        metrics: [{ label: "Price per second", value: "$0.30" }],
      },
      {
        name: "sora-2-pro (XL)",
        description: "Portrait 1024x1792, Landscape 1792x1024",
        media: "video",
        metrics: [{ label: "Price per second", value: "$0.50" }],
      },
    ],
  },
  {
    id: "image",
    title: "Image generation API",
    subtitle: "Latest GPT-image family for text and image inputs.",
    entries: [
      {
        name: "GPT-image-1.5 (text)",
        metrics: [
          { label: "Input", value: "$5.00 / 1M tokens" },
          { label: "Cached input", value: "$1.25 / 1M tokens" },
          { label: "Output", value: "$10.00 / 1M tokens", note: "*" },
        ],
      },
      {
        name: "GPT-image-1 (text)",
        metrics: [
          { label: "Input", value: "$5.00 / 1M tokens" },
          { label: "Cached input", value: "$1.25 / 1M tokens" },
          { label: "Output", value: "-" },
        ],
      },
      {
        name: "GPT-image-1-mini (text)",
        metrics: [
          { label: "Input", value: "$2.00 / 1M tokens" },
          { label: "Cached input", value: "$0.20 / 1M tokens" },
          { label: "Output", value: "-" },
        ],
      },
      {
        name: "GPT-image-1.5 (image)",
        metrics: [
          { label: "Input", value: "$8.00 / 1M tokens" },
          { label: "Cached input", value: "$2.00 / 1M tokens" },
          { label: "Output", value: "$32.00 / 1M tokens" },
        ],
      },
      {
        name: "GPT-image-1 (image)",
        metrics: [
          { label: "Input", value: "$10.00 / 1M tokens" },
          { label: "Cached input", value: "$2.50 / 1M tokens" },
          { label: "Output", value: "$40.00 / 1M tokens" },
        ],
      },
      {
        name: "GPT-image-1-mini (image)",
        metrics: [
          { label: "Input", value: "$2.50 / 1M tokens" },
          { label: "Cached input", value: "$0.25 / 1M tokens" },
          { label: "Output", value: "$8.00 / 1M tokens" },
        ],
      },
    ],
  },
  {
    id: "tools",
    title: "Platform tools",
    subtitle: "Extend capabilities with built-in tools and upcoming AgentKit billing.",
    entries: [
      {
        name: "Code Interpreter",
        metrics: [{ label: "Cost", value: "$0.03 / session" }],
      },
      {
        name: "File search storage",
        metrics: [{ label: "Cost", value: "$0.10 / GB-day (first GB free)" }],
      },
      {
        name: "File search tool", 
        description: "Responses API only",
        metrics: [{ label: "Cost", value: "$2.50 / 1K tool calls" }],
      },
      {
        name: "Web search tools",
        metrics: [
          { label: "All models", value: "$10.00 / 1K calls + model-rate search tokens" },
          { label: "Preview (reasoning)", value: "$10.00 / 1K calls + model-rate search tokens" },
          { label: "Preview (non-reasoning)", value: "$25.00 / 1K calls + free search tokens" },
        ],
        note:
          "gpt-4o-mini and gpt-4.1-mini non-preview calls are billed as a fixed 8K input tokens block",
      },
      {
        name: "AgentKit",
        metrics: [
          { label: "Billing", value: "Starts Nov 1, 2025" },
          { label: "Free tier", value: "1 GB uploads per account per month" },
          { label: "Beyond free tier", value: "$0.10 / GB-day" },
        ],
      },
    ],
  },
];
