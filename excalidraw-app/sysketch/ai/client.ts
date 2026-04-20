import { runAnthropicReview } from "../providers/anthropic";
import { runGeminiReview } from "../providers/gemini";
import { runOpenAIReview } from "../providers/openai";
import type { AIProvider } from "../types";

export const requestReview = async (params: {
  provider: AIProvider;
  apiKey: string;
  model: string;
  openAIBaseUrl?: string;
  prompt: string;
  signal?: AbortSignal;
}) => {
  if (params.provider === "openai") {
    return runOpenAIReview({
      ...params,
      baseUrl: params.openAIBaseUrl,
    });
  }

  if (params.provider === "anthropic") {
    return runAnthropicReview(params);
  }

  return runGeminiReview(params);
};
