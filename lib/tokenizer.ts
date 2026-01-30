import { Tiktoken } from "@dqbd/tiktoken/lite";
import cl100k_base from "@dqbd/tiktoken/encoders/cl100k_base.json";

let encoder: Tiktoken | null = null;

function getEncoder(): Tiktoken {
  if (!encoder) {
    encoder = new Tiktoken(
      cl100k_base.bpe_ranks,
      cl100k_base.special_tokens,
      cl100k_base.pat_str
    );
  }

  return encoder;
}

export function countPromptTokens(text: string): number {
  if (!text.trim()) {
    return 0;
  }

  try {
    const encoding = getEncoder();
    return encoding.encode(text).length;
  } catch (error) {
    // Fallback heuristic: 4 characters per token
    return Math.ceil(text.length / 4);
  }
}
