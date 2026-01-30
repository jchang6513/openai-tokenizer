"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_MODEL_ID,
  MODEL_PRICING,
  costForTokens,
  tokensForImage,
} from "../lib/pricing";
import type { DetailLevel, ModelId } from "../lib/pricing";
import { countPromptTokens, ensureTokenizerLoaded } from "../lib/tokenizer";

const numberFormatter = new Intl.NumberFormat("en-US");
const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 4,
  maximumFractionDigits: 6,
});

type PromptImage = {
  id: string;
  name: string;
  width: number;
  height: number;
  detail: DetailLevel;
  sizeLabel: string;
};

const SAMPLE_PROMPT = `You are a helpful AI assistant. Analyze the attached receipts and summarize the total spent by category.`;

export default function HomePage() {
  const [modelId, setModelId] = useState<ModelId>(DEFAULT_MODEL_ID);
  const [prompt, setPrompt] = useState<string>(SAMPLE_PROMPT);
  const [expectedOutputTokens, setExpectedOutputTokens] = useState<number>(250);
  const [images, setImages] = useState<PromptImage[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [tokenizerReadyVersion, setTokenizerReadyVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    ensureTokenizerLoaded()
      .then(() => {
        if (!cancelled) {
          setTokenizerReadyVersion((value) => value + 1);
        }
      })
      .catch(() => {
        // tokenizer failed to load; fallback estimate will remain active
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const pricing = MODEL_PRICING[modelId];

  const imageEstimates = useMemo(() => {
    return images.map((image) => {
      const { tiles, tokens } = tokensForImage(
        image.width,
        image.height,
        pricing,
        image.detail
      );
      return { ...image, tiles, tokens };
    });
  }, [images, pricing]);

  const textTokens = useMemo(
    () => countPromptTokens(prompt),
    [prompt, tokenizerReadyVersion]
  );
  const imageTokens = useMemo(
    () => imageEstimates.reduce((sum, image) => sum + image.tokens, 0),
    [imageEstimates]
  );

  const textCost = costForTokens(textTokens, pricing.inputCostPerMillion);
  const imageCost = costForTokens(imageTokens, pricing.inputCostPerMillion);
  const outputCost = costForTokens(
    expectedOutputTokens,
    pricing.outputCostPerMillion
  );

  const totalTokens = textTokens + imageTokens + expectedOutputTokens;
  const totalCost = textCost + imageCost + outputCost;

  const handlePromptChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(event.target.value);
  };

  const handleExpectedTokensChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value);
    setExpectedOutputTokens(Number.isNaN(value) ? 0 : Math.max(0, value));
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files?.length) {
      return;
    }

    const files = Array.from(event.target.files);
    setStatusMessage("Reading images...");

    try {
      const newImages = await Promise.all(
        files.map(async (file) => {
          const dimensions = await readImageDimensions(file);
          return {
            id: createId(),
            name: file.name,
            width: dimensions.width,
            height: dimensions.height,
            detail: "high" as DetailLevel,
            sizeLabel: formatFileSize(file.size),
          } satisfies PromptImage;
        })
      );

      setImages((prev) => [...prev, ...newImages]);
      setStatusMessage(null);
    } catch (error) {
      console.error(error);
      setStatusMessage("Unable to read one of the selected images");
    } finally {
      event.target.value = "";
    }
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const updateDetail = (id: string, detail: DetailLevel) => {
    setImages((prev) =>
      prev.map((image) => (image.id === id ? { ...image, detail } : image))
    );
  };

  return (
    <main className="relative min-h-screen bg-slate-950">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.25),transparent_60%)]" />
      <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-12">
        <header className="relative text-center">
          <a
            href="https://github.com/jchang6513/openai-tokenizer"
            target="_blank"
            rel="noreferrer"
            className="absolute right-0 top-0 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-100 transition hover:border-blue-400 hover:text-blue-200"
          >
            <GitHubMark className="h-4 w-4" />
            <span>GitHub</span>
          </a>
          <p className="font-semibold uppercase tracking-[0.35em] text-blue-400">
            OpenAI Prompt Budget
          </p>
          <h1 className="mt-4 text-4xl font-bold text-slate-50 md:text-5xl">
            Estimate text + image tokens before you ship
          </h1>
          <p className="mx-auto mt-4 max-w-3xl text-lg text-slate-300">
            Inspired by the Claude tokenizer, this browser-based tool approximates
            OpenAI pricing using <code className="rounded bg-slate-900 px-1">cl100k</code>{" "}
            tokens for text and 512x512 tiling for images. Nothing leaves your
            device--safe for pre-flight budgeting and demos.
          </p>
          <p className="mx-auto mt-3 inline-flex items-center justify-center gap-2 rounded-full border border-blue-400/50 bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-100">
            <span>Built entirely via OpenAI Codex prompts</span>
            <span className="text-xs uppercase tracking-widest text-blue-300">Human-free coding</span>
          </p>
        </header>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <section className="space-y-6">
            <ModelSelector modelId={modelId} onChange={setModelId} />

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-blue-500/5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">Prompt</h2>
                  <p className="text-sm text-slate-400">
                    Paste the entire user message to inspect token usage
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wide text-slate-400">
                    Text tokens
                  </p>
                  <p className="text-2xl font-semibold">
                    {numberFormatter.format(textTokens)}
                  </p>
                </div>
              </div>
              <textarea
                value={prompt}
                onChange={handlePromptChange}
                rows={10}
                className="mt-4 w-full rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-base text-slate-100 placeholder:text-slate-500 focus:border-blue-400 focus:outline-none"
                placeholder="Describe your task, system prompt, and any other context..."
              />
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">Images</h2>
                  <p className="text-sm text-slate-400">
                    Upload reference images to project vision tokens
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-blue-400/40 bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-200 transition hover:bg-blue-500/20">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <span>Upload images</span>
                </label>
              </div>

              {statusMessage && (
                <p className="mt-4 rounded-2xl bg-blue-500/10 px-4 py-2 text-sm text-blue-200">
                  {statusMessage}
                </p>
              )}

              {imageEstimates.length === 0 ? (
                <p className="mt-6 text-sm text-slate-400">
                  No images yet. Attach files to see their impact on token usage.
                </p>
              ) : (
                <ul className="mt-6 space-y-4">
                  {imageEstimates.map((image) => (
                    <li
                      key={image.id}
                      className="rounded-2xl border border-white/10 bg-slate-950/50 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-base font-semibold text-white">
                            {image.name}
                          </p>
                          <p className="text-sm text-slate-400">
                            {image.width}x{image.height}px | {image.sizeLabel} | {image.tiles} tiles
                          </p>
                        </div>
                        <button
                          onClick={() => removeImage(image.id)}
                          className="text-sm text-slate-400 transition hover:text-red-400"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <label className="text-sm text-slate-400">Detail level</label>
                        <select
                          value={image.detail}
                          onChange={(event) =>
                            updateDetail(image.id, event.target.value as DetailLevel)
                          }
                          className="rounded-full border border-white/10 bg-slate-900/80 px-3 py-2 text-sm"
                        >
                          <option value="high">High ({pricing.highDetailTokensPerTile} tokens/tile)</option>
                          <option value="low">Low ({pricing.lowDetailTokensPerTile} tokens/tile)</option>
                        </select>
                        <div className="ml-auto text-right">
                          <p className="text-xs uppercase tracking-wide text-slate-400">
                            Tokens
                          </p>
                          <p className="text-xl font-semibold">
                            {numberFormatter.format(image.tokens)}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <aside className="space-y-6">
            <SummaryCard
              title="Cost summary"
              entries={[
                {
                  label: "Text tokens",
                  tokens: textTokens,
                  cost: textCost,
                },
                {
                  label: "Image tokens",
                  tokens: imageTokens,
                  cost: imageCost,
                },
                {
                  label: "Output tokens",
                  tokens: expectedOutputTokens,
                  cost: outputCost,
                },
              ]}
              totalTokens={totalTokens}
              totalCost={totalCost}
            />

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <label className="text-sm text-slate-300">Estimated output tokens</label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={50}
                value={expectedOutputTokens}
                onChange={handleExpectedTokensChange}
                className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-lg"
              />
              <p className="mt-2 text-sm text-slate-400">
                Optional helper to capture the assistant response size. This only
                affects the budget preview.
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-sm text-slate-300">
              <h3 className="text-base font-semibold text-white">How it works</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-400">
                <li>
                  Text counts use the <code>cl100k_base</code> tokenizer via
                  <code>@dqbd/tiktoken</code> and should match GPT-4o inputs closely.
                </li>
                <li>
                  Image tokens rely on 512x512 tiles. High detail = 85 tokens per
                  tile, low detail = 42 tokens.
                </li>
                <li>
                  Pricing is hard-coded from May 2024 OpenAI docs--update
                  <code>lib/pricing.ts</code> when rates change.
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unable to parse image"));
    };
    img.src = url;
  });
}

type ModelSelectorProps = {
  modelId: ModelId;
  onChange: (id: ModelId) => void;
};

function ModelSelector({ modelId, onChange }: ModelSelectorProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900/70 to-slate-900/30 p-6 shadow-2xl shadow-blue-500/10">
      <h2 className="text-lg font-semibold text-white">Target model</h2>
      <p className="text-sm text-slate-400">
        Pick the exact OpenAI model to use for the cost projection.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {Object.values(MODEL_PRICING).map((model) => {
          const selected = model.id === modelId;
          return (
            <button
              type="button"
              key={model.id}
              onClick={() => onChange(model.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                selected
                  ? "border-blue-400 bg-blue-500/10"
                  : "border-white/10 bg-slate-950/40 hover:border-white/30"
              }`}
            >
              <p className="text-base font-semibold text-white">{model.label}</p>
              <p className="text-sm text-slate-400">{model.description}</p>
              <p className="mt-2 text-xs text-slate-400">
                {`$${model.inputCostPerMillion.toFixed(2)} / 1M input | $${model.outputCostPerMillion.toFixed(2)} / 1M output`}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

type SummaryCardProps = {
  title: string;
  entries: { label: string; tokens: number; cost: number }[];
  totalTokens: number;
  totalCost: number;
};

function SummaryCard({ title, entries, totalTokens, totalCost }: SummaryCardProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-xl">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      <div className="mt-4 space-y-4">
        {entries.map((entry) => (
          <div key={entry.label} className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">{entry.label}</p>
              <p className="text-xl font-semibold">
                {numberFormatter.format(entry.tokens)} tokens
              </p>
            </div>
            <p className="text-lg font-semibold text-blue-200">
              {usdFormatter.format(entry.cost)}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-2xl border border-white/10 bg-slate-950/70 p-4">
        <p className="text-xs uppercase tracking-wide text-slate-400">Total</p>
        <p className="text-2xl font-semibold text-white">
          {numberFormatter.format(totalTokens)} tokens
        </p>
        <p className="text-lg font-semibold text-blue-200">
          {usdFormatter.format(totalCost)}
        </p>
      </div>
    </div>
  );
}

function GitHubMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={className}
      role="img"
    >
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.48-2 0-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.68 7.68 0 0 1 8 4.69c.68.003 1.36.09 2 .26 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.19 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"
      />
    </svg>
  );
}
