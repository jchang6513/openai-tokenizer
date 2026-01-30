type TiktokenModule = typeof import("@dqbd/tiktoken/lite");
type EncoderInstance = InstanceType<TiktokenModule["Tiktoken"]>;

let encoder: EncoderInstance | null = null;
let loadPromise: Promise<EncoderInstance> | null = null;

function fallbackEstimate(text: string): number {
  return Math.ceil(text.length / 4);
}

async function loadEncoder(): Promise<EncoderInstance> {
  const [{ Tiktoken }, cl100kBase] = await Promise.all([
    import("@dqbd/tiktoken/lite"),
    import("@dqbd/tiktoken/encoders/cl100k_base.json"),
  ]);

  return new Tiktoken(
    cl100kBase.bpe_ranks,
    cl100kBase.special_tokens,
    cl100kBase.pat_str
  );
}

export async function ensureTokenizerLoaded(): Promise<void> {
  if (encoder) {
    return;
  }

  if (!loadPromise) {
    loadPromise = loadEncoder().catch((error) => {
      console.error("Failed to load tokenizer", error);
      loadPromise = null;
      throw error;
    });
  }

  try {
    encoder = await loadPromise;
  } catch (error) {
    // Swallow the error here so the UI can fall back gracefully.
  }
}

export function countPromptTokens(text: string): number {
  if (!text.trim()) {
    return 0;
  }

  if (!encoder && !loadPromise) {
    void ensureTokenizerLoaded();
  }

  if (!encoder) {
    return fallbackEstimate(text);
  }

  return encoder.encode(text).length;
}
