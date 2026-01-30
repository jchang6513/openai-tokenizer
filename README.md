# OpenAI Token Cost Explorer

A Next.js + React web app (inspired by [claude-tokenizer.vercel.app](https://claude-tokenizer.vercel.app/)) that estimates how many tokens and dollars a multimodal OpenAI prompt will consume. It runs entirely in the browser so you can prototype prompts before calling the API or shipping UX flows.

## Features

- ✅ Accurate text counts via the `cl100k_base` tokenizer from `@dqbd/tiktoken`.
- 🖼️ Drag-and-drop image uploads with automatic dimension detection and tile math (512x512 tiles, 85/42 tokens per tile).
- 💸 Built-in pricing table now mirrors the official OpenAI page (GPT-5.2 family, GPT-4.1 finetuning tiers, realtime/image APIs, tool pricing) so you can browse the latest numbers inline.
- 🌗 Light/dark UI toggle plus a streamlined prompt-first layout so the important controls stay front and center.
- 📊 Live token + USD breakdown for text, images, and expected assistant output.
- 🔒 Client-side only—safe to host on Vercel without exposing API keys.

## Getting started

```bash
pnpm install   # or npm install / yarn install
pnpm dev       # start Next.js dev server on http://localhost:3000
```

The project uses the Next.js App Router, Tailwind CSS, and TypeScript. All source lives under `app/` and `lib/`.

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the repo on [vercel.com/new](https://vercel.com/new) and select the **Next.js** framework preset.
3. No environment variables are required. The default build command (`next build`) and output (`.next`) already match Vercel defaults.
4. Click deploy—you should have a hosted tokenizer within a minute.

## Customizing models or pricing

Update `lib/pricing.ts` to tweak:

- Model IDs, labels, and descriptions.
- Input/output cost per million tokens.
- Tokens per 512x512 tile for high/low detail, or the tile size itself.

The UI will automatically pull from that table.

## How token counting works

- Text tokenization uses the lightweight `@dqbd/tiktoken/lite` package with the `cl100k_base` vocabulary (same as GPT-4o). If the tokenizer fails to load it falls back to a simple characters/4 heuristic.
- Vision tokens follow OpenAI's May 2024 guidance: each image is tiled in 512x512 squares, then multiplied by 85 (high detail) or 42 (low detail) tokens per tile. The selected model's input pricing is applied to both text and image tokens.
- The "Pricing snapshot" section on the homepage is populated from `lib/pricing.ts` and mirrors the official OpenAI pricing categories (flagship, fine-tuning, realtime, Sora, image gen, platform tools). Update that file whenever OpenAI changes the public pricing page.

## Notes & attribution

- Because everything runs client-side, very large prompts or dozens of images may impact browser performance.
- Always compare against real API invoices before rolling changes into production.
- The entire codebase (UI, logic, copy) was produced collaboratively with OpenAI's Codex coding agent—no manual coding outside of prompts.
