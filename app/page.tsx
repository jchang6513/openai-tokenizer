"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_MODEL_ID,
  MODEL_CATEGORY_METADATA,
  MODEL_CATEGORY_ORDER,
  MODEL_PRICING,
  PRICING_SECTIONS,
  costForTokens,
  tokensForImage,
} from "../lib/pricing";
import type { DetailLevel, ModelId, PricingSection } from "../lib/pricing";
import { countPromptTokens, ensureTokenizerLoaded } from "../lib/tokenizer";

const numberFormatter = new Intl.NumberFormat("en-US");
const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 4,
  maximumFractionDigits: 6,
});

type ThemeMode = "dark" | "light";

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
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem("tokenizer-theme");
      if (stored === "dark" || stored === "light") {
        return stored;
      }
    }
    return "dark";
  });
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
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("tokenizer-theme", theme);
    }
  }, [theme]);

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

  const themeBackground =
    theme === "dark"
      ? "bg-slate-950 text-slate-100"
      : "bg-slate-50 text-slate-900";
  const overlayClass =
    theme === "dark"
      ? "bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.25),transparent_60%)]"
      : "bg-[radial-gradient(circle_at_top,rgba(14,165,233,0.2),transparent_60%)]";
  const textPrimary = theme === "dark" ? "text-slate-100" : "text-slate-900";
  const textSecondary = theme === "dark" ? "text-slate-400" : "text-slate-600";
  const accentText = theme === "dark" ? "text-blue-200" : "text-blue-600";
  const codeTokenClass =
    theme === "dark"
      ? "rounded bg-slate-900 px-1 text-slate-100"
      : "rounded bg-slate-200 px-1 text-slate-700";
  const standardCard =
    theme === "dark"
      ? "rounded-3xl border border-white/10 bg-slate-900/60"
      : "rounded-3xl border border-slate-200 bg-white";

  return (
    <main className={`relative min-h-screen transition ${themeBackground}`}>
      <div className={`pointer-events-none absolute inset-0 ${overlayClass}`} />
      <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-12">
        <header className="relative text-center">
          <div className="mb-6 flex flex-wrap items-center justify-center gap-3 sm:justify-end">
            <a
              href="https://github.com/jchang6513/openai-tokenizer"
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${
                theme === "dark"
                  ? "border-white/10 bg-white/5 text-slate-100 hover:border-blue-400 hover:text-blue-200"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-500"
              }`}
            >
              <GitHubMark className="h-4 w-4" />
              <span>GitHub</span>
            </a>
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${
                theme === "dark"
                  ? "border-white/10 bg-white/5 text-slate-100 hover:border-blue-400 hover:text-blue-200"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-500"
              }`}
            >
              <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
            </button>
          </div>
          <p className="font-semibold uppercase tracking-[0.35em] text-blue-400">
            OpenAI Prompt Budget
          </p>
          <h1 className={`mt-4 text-4xl font-bold md:text-5xl ${textPrimary}`}>
            Estimate text + image tokens before you ship
          </h1>
          <p className={`mx-auto mt-4 max-w-3xl text-base md:text-lg ${textSecondary}`}>
            Inspired by the Claude tokenizer, this browser-based tool approximates
            OpenAI pricing using <code className={codeTokenClass}>cl100k</code>{" "}
            tokens for text and 512x512 tiling for images. Nothing leaves your
            device--safe for pre-flight budgeting and demos.
          </p>
          <p
            className={`mx-auto mt-3 inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${
              theme === "dark"
                ? "border-blue-400/50 bg-blue-500/10 text-blue-100"
                : "border-blue-200 bg-blue-50 text-blue-700"
            }`}
          >
            <span>Built entirely via OpenAI Codex prompts</span>
            <span className={`text-xs uppercase tracking-widest ${accentText}`}>
              Human-free coding
            </span>
          </p>
        </header>

        <div className="mt-12 grid gap-6 lg:grid-cols-2 lg:items-start">
          <section className="flex flex-col gap-6">
            <div
              className={`rounded-3xl border p-6 shadow-xl ${
                theme === "dark"
                  ? "border-blue-400/30 bg-gradient-to-br from-slate-900/80 to-slate-900/40 shadow-blue-500/30"
                  : "border-blue-200/70 bg-gradient-to-br from-white to-blue-50 shadow-blue-200/60"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className={`text-lg font-semibold ${textPrimary}`}>Prompt</h2>
                  <p className={`text-sm ${textSecondary}`}>
                    Paste the entire user message to inspect token usage
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-xs uppercase tracking-wide ${textSecondary}`}>
                    Text tokens
                  </p>
                  <p className={`text-2xl font-semibold ${textPrimary}`}>
                    {numberFormatter.format(textTokens)}
                  </p>
                </div>
              </div>
              <textarea
                value={prompt}
                onChange={handlePromptChange}
                rows={10}
                className={`mt-4 w-full rounded-2xl border p-4 text-base placeholder:text-slate-500 focus:outline-none ${
                  theme === "dark"
                    ? "border-white/10 bg-slate-950/60 text-slate-100 focus:border-blue-400"
                    : "border-slate-300 bg-white text-slate-900 focus:border-blue-400"
                }`}
                placeholder="Describe your task, system prompt, and any other context..."
              />
            </div>

            <div className={`${standardCard} p-6 flex-1`}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className={`text-lg font-semibold ${textPrimary}`}>Images</h2>
                  <p className={`text-sm ${textSecondary}`}>
                    Upload reference images to project vision tokens
                  </p>
                </div>
                <label
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                    theme === "dark"
                      ? "border-blue-400/40 bg-blue-500/10 text-blue-200 hover:bg-blue-500/20"
                      : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                  }`}
                >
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
                <p
                  className={`mt-4 rounded-2xl px-4 py-2 text-sm ${
                    theme === "dark"
                      ? "bg-blue-500/10 text-blue-200"
                      : "bg-blue-50 text-blue-700"
                  }`}
                >
                  {statusMessage}
                </p>
              )}

              {imageEstimates.length === 0 ? (
                <p className={`mt-6 text-sm ${textSecondary}`}>
                  No images yet. Attach files to see their impact on token usage.
                </p>
              ) : (
                <ul className="mt-6 space-y-4">
                  {imageEstimates.map((image) => (
                    <li
                      key={image.id}
                      className={`rounded-2xl border p-4 ${
                        theme === "dark"
                          ? "border-white/10 bg-slate-950/50"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className={`text-base font-semibold ${textPrimary}`}>{image.name}</p>
                          <p className={`text-sm ${textSecondary}`}>
                            {image.width}x{image.height}px | {image.sizeLabel} | {image.tiles} tiles
                          </p>
                        </div>
                        <button
                          onClick={() => removeImage(image.id)}
                          className={`text-sm transition hover:text-red-400 ${textSecondary}`}
                        >
                          Remove
                        </button>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <label className={`text-sm ${textSecondary}`}>Detail level</label>
                        <select
                          value={image.detail}
                          onChange={(event) =>
                            updateDetail(image.id, event.target.value as DetailLevel)
                          }
                          className={`rounded-full border px-3 py-2 text-sm ${
                            theme === "dark"
                              ? "border-white/10 bg-slate-900/80"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          <option value="high">High ({pricing.highDetailTokensPerTile} tokens/tile)</option>
                          <option value="low">Low ({pricing.lowDetailTokensPerTile} tokens/tile)</option>
                        </select>
                        <div className="ml-auto text-right">
                          <p className={`text-xs uppercase tracking-wide ${textSecondary}`}>
                            Tokens
                          </p>
                          <p className={`text-xl font-semibold ${textPrimary}`}>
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

          <div className="flex flex-col gap-6">
            <ModelSelectorCard theme={theme} modelId={modelId} onChange={setModelId} />

            <SummaryCard
              theme={theme}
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
            >
              <div>
                <label className={`text-xs uppercase tracking-wide ${textSecondary}`}>
                  Estimated output tokens
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={50}
                  value={expectedOutputTokens}
                  onChange={handleExpectedTokensChange}
                  className={`mt-2 w-full rounded-2xl border px-4 py-2 text-base ${
                    theme === "dark"
                      ? "border-white/10 bg-slate-950/60"
                      : "border-slate-300 bg-white"
                  }`}
                />
                <p className={`mt-2 text-xs ${textSecondary}`}>
                  Optional helper to capture assistant response size.
                </p>
              </div>
            </SummaryCard>
          </div>
        </div>

        <section className={`${standardCard} mt-16 p-6 text-sm`}>
          <h3 className={`text-base font-semibold ${textPrimary}`}>How it works</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div>
              <p className={`text-xs uppercase tracking-wide ${accentText}`}>Text</p>
              <p className={`text-sm ${textSecondary}`}>
                Uses the cl100k_base tokenizer via @dqbd/tiktoken for GPT-4o compatibility.
              </p>
            </div>
            <div>
              <p className={`text-xs uppercase tracking-wide ${accentText}`}>Vision</p>
              <p className={`text-sm ${textSecondary}`}>
                Estimates 512x512 tiles (85 tokens high detail, 42 low detail) per image.
              </p>
            </div>
            <div>
              <p className={`text-xs uppercase tracking-wide ${accentText}`}>Pricing</p>
              <p className={`text-sm ${textSecondary}`}>
                Mirrors the official OpenAI pricing table maintained in lib/pricing.ts.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-12">
          <PricingSnapshot theme={theme} sections={PRICING_SECTIONS} />
        </section>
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

type ModelSelectorCardProps = {
  theme: ThemeMode;
  modelId: ModelId;
  onChange: (id: ModelId) => void;
};

function ModelSelectorCard({ theme, modelId, onChange }: ModelSelectorCardProps) {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen((prev) => !prev);
  const categories = MODEL_CATEGORY_ORDER.filter((category) =>
    Object.values(MODEL_PRICING).some((model) => model.category === category)
  );
  const activeModel = MODEL_PRICING[modelId];
  const activeCategory = MODEL_CATEGORY_METADATA[activeModel.category];
  const textPrimary = theme === "dark" ? "text-slate-100" : "text-slate-900";
  const textSecondary = theme === "dark" ? "text-slate-400" : "text-slate-600";
  const dropdownBg = theme === "dark" ? "bg-slate-900" : "bg-white";
  const dropdownBorder = theme === "dark" ? "border-white/10" : "border-slate-200";
  const cardShell =
    theme === "dark"
      ? "rounded-3xl border border-white/10 bg-slate-900/60"
      : "rounded-3xl border border-slate-200 bg-white";

  return (
    <div className={`relative p-5 ${cardShell}`}>
      <div className="flex items-center justify-between">
        <div>
          <h2 className={`text-lg font-semibold ${textPrimary}`}>Target model</h2>
          <p className={`text-sm ${textSecondary}`}>
            Choose the exact tier powering this cost simulation.
          </p>
        </div>
        <span className={`text-xs uppercase tracking-[0.3em] ${textSecondary}`}>
          {activeCategory?.label ?? activeModel.category}
        </span>
      </div>
      <button
        type="button"
        onClick={toggle}
        className={`mt-3 flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm ${
          theme === "dark"
            ? "border-white/10 bg-slate-950/60"
            : "border-slate-200 bg-white"
        }`}
      >
        <div>
          <p className={`text-xs uppercase tracking-wide ${textSecondary}`}>Target model</p>
          <p className={`text-base font-semibold ${textPrimary}`}>{activeModel.label}</p>
          <p className={`text-xs ${textSecondary}`}>
            {activeModel.description}
          </p>
        </div>
        <span className={`text-lg ${textSecondary}`}>{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div
          className={`absolute z-10 mt-2 max-h-80 w-full overflow-y-auto rounded-2xl border ${dropdownBorder} ${dropdownBg} shadow-2xl`}
        >
          {categories.map((category) => {
            const meta = MODEL_CATEGORY_METADATA[category];
            return (
              <div key={category} className="p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-blue-400">{meta.label}</p>
                <p className={`text-xs ${textSecondary}`}>{meta.description}</p>
                <div className="mt-3 grid gap-2">
                  {Object.values(MODEL_PRICING)
                    .filter((model) => model.category === category)
                    .map((model) => {
                      const selected = model.id === modelId;
                      return (
                        <button
                          key={model.id}
                          type="button"
                          onClick={() => {
                            onChange(model.id);
                            setOpen(false);
                          }}
                          className={`rounded-xl border px-3 py-2 text-left text-sm transition ${
                            selected
                              ? theme === "dark"
                                ? "border-blue-400 bg-blue-500/10"
                                : "border-blue-300 bg-blue-50"
                              : theme === "dark"
                              ? "border-white/10 bg-slate-950/40 hover:border-white/30"
                              : "border-slate-200 bg-white hover:border-slate-400"
                          }`}
                        >
                          <p className={`font-semibold ${textPrimary}`}>{model.label}</p>
                          <p className={`text-xs ${textSecondary}`}>{model.description}</p>
                          <p className={`text-xs ${textSecondary}`}>
                            {`$${model.inputCostPerMillion.toFixed(2)} / 1M in | $${model.outputCostPerMillion.toFixed(2)} / 1M out`}
                          </p>
                        </button>
                      );
                    })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

type SummaryCardProps = {
  theme: ThemeMode;
  title: string;
  entries: { label: string; tokens: number; cost: number }[];
  totalTokens: number;
  totalCost: number;
  children?: React.ReactNode;
};

function SummaryCard({ theme, title, entries, totalTokens, totalCost, children }: SummaryCardProps) {
  const containerClass =
    theme === "dark"
      ? "border-white/10 bg-slate-900/60"
      : "border-slate-200 bg-white";
  const textPrimary = theme === "dark" ? "text-slate-100" : "text-slate-900";
  const textSecondary = theme === "dark" ? "text-slate-400" : "text-slate-600";
  const accentText = theme === "dark" ? "text-blue-200" : "text-blue-600";
  const totalCard =
    theme === "dark"
      ? "border-white/10 bg-slate-950/70"
      : "border-slate-200 bg-slate-100";

  return (
    <div className={`rounded-3xl border p-6 shadow-xl ${containerClass}`}>
      <h2 className={`text-lg font-semibold ${textPrimary}`}>{title}</h2>
      <div className="mt-4 space-y-4">
        {entries.map((entry) => (
          <div key={entry.label} className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${textSecondary}`}>{entry.label}</p>
              <p className={`text-xl font-semibold ${textPrimary}`}>
                {numberFormatter.format(entry.tokens)} tokens
              </p>
            </div>
            <p className={`text-lg font-semibold ${accentText}`}>
              {usdFormatter.format(entry.cost)}
            </p>
          </div>
        ))}
      </div>
      <div className={`mt-6 rounded-2xl border p-4 ${totalCard}`}>
        <p className={`text-xs uppercase tracking-wide ${textSecondary}`}>Total</p>
        <p className={`text-2xl font-semibold ${textPrimary}`}>
          {numberFormatter.format(totalTokens)} tokens
        </p>
        <p className={`text-lg font-semibold ${accentText}`}>
          {usdFormatter.format(totalCost)}
        </p>
      </div>
      {children && <div className="mt-5 border-t border-white/5 pt-4">{children}</div>}
    </div>
  );
}

type PricingSnapshotProps = {
  theme: ThemeMode;
  sections: PricingSection[];
};

function PricingSnapshot({ theme, sections }: PricingSnapshotProps) {
  const [openSectionId, setOpenSectionId] = useState<string | null>(sections[0]?.id ?? null);

  const textPrimary = theme === "dark" ? "text-slate-100" : "text-slate-900";
  const textSecondary = theme === "dark" ? "text-slate-400" : "text-slate-600";
  const surface =
    theme === "dark"
      ? "border-white/10 bg-slate-950/40"
      : "border-slate-200 bg-white";

  return (
    <div className="space-y-10">
      <div className="text-center">
        <p className={`text-xs uppercase tracking-[0.35em] ${textSecondary}`}>
          Pricing snapshot
        </p>
        <h2 className={`mt-2 text-3xl font-semibold ${textPrimary}`}>
          Direct excerpts from the latest OpenAI pricing page
        </h2>
        <p className={`mt-3 text-sm ${textSecondary}`}>
          Toggle each category to explore flagship tiers, fine-tuning, realtime, video, image generation,
          and platform tools.
        </p>
      </div>
      <div className="space-y-4">
        {sections.map((section) => {
          const isOpen = section.id === openSectionId;
          return (
            <article key={section.id} className={`rounded-3xl border ${surface}`}>
              <button
                type="button"
                onClick={() => setOpenSectionId(isOpen ? null : section.id)}
                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
              >
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-blue-400">
                    {section.title}
                  </p>
                  <p className={`mt-1 text-sm ${textSecondary}`}>{section.subtitle}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-semibold uppercase tracking-[0.35em] ${textSecondary}`}>
                    {section.entries.length} items
                  </span>
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-sm transition ${
                      theme === "dark" ? "border-white/10 text-slate-100" : "border-slate-300 text-slate-600"
                    } ${isOpen ? "rotate-45" : ""}`}
                  >
                    +
                  </span>
                </div>
              </button>
              {isOpen && (
                <div
                  className={`border-t px-6 py-5 ${
                    theme === "dark" ? "border-white/10" : "border-slate-200"
                  }`}
                >
                  <div className="grid gap-4 md:grid-cols-2">
                    {section.entries.map((entry) => (
                      <div
                        key={entry.name}
                        className={`rounded-2xl border p-4 ${
                          theme === "dark"
                            ? "border-white/5 bg-slate-900/60"
                            : "border-slate-200 bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className={`text-base font-semibold ${textPrimary}`}>
                              {entry.name}
                            </p>
                            {entry.description && (
                              <p className={`text-sm ${textSecondary}`}>{entry.description}</p>
                            )}
                          </div>
                          {entry.media && (
                            <span
                              className={`rounded-full px-3 py-1 text-xs ${
                                theme === "dark"
                                  ? "bg-white/10 text-slate-300"
                                  : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              {entry.media}
                            </span>
                          )}
                        </div>
                        <dl className={`mt-3 space-y-1 text-sm ${textSecondary}`}>
                          {entry.metrics.map((metric) => (
                            <div key={`${entry.name}-${metric.label}`} className="flex justify-between gap-2">
                              <dt>{metric.label}</dt>
                              <dd className={`font-medium ${textPrimary}`}>{metric.value}</dd>
                            </div>
                          ))}
                        </dl>
                        {entry.note && (
                          <p className={`mt-2 text-xs ${textSecondary}`}>{entry.note}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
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
