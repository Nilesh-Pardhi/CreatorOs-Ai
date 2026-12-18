import "server-only";
import { GoogleGenAI, ThinkingLevel, type Schema } from "@google/genai";

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim() ?? "";
  return key.length > 10 && !key.includes("your-gemini-api-key");
}

function getCandidateModels(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const ordered = [
    configured || "gemini-3.1-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
  ];
  return Array.from(new Set(ordered.filter(Boolean)));
}

function getThinkingLevelForModel(model: string): ThinkingLevel {
  if (model.includes("flash-lite") || model.includes("3.6-flash")) {
    return ThinkingLevel.MINIMAL;
  }
  return ThinkingLevel.LOW;
}

function isRetryableError(err: unknown): boolean {
  const msg =
    err instanceof Error ? err.message : typeof err === "string" ? err : "";
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("429") ||
    msg.includes("404") ||
    msg.includes("aborted") ||
    msg.includes("TimeoutError")
  );
}

export async function generateStructuredJsonWithGemini(params: {
  prompt: string;
  temperature: number;
  responseSchema: Schema;
}): Promise<{ text: string; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || !isGeminiConfigured()) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to .env.local."
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const models = getCandidateModels();
  let lastError: unknown;

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.prompt,
        config: {
          temperature: params.temperature,
          thinkingConfig: { thinkingLevel: getThinkingLevelForModel(model) },
          responseMimeType: "application/json",
          responseSchema: params.responseSchema,
          abortSignal: AbortSignal.timeout(25000),
        },
      });

      const text = response.text;
      if (!text) {
        throw new Error(`Gemini (${model}) returned an empty response.`);
      }

      return { text, model };
    } catch (err) {
      lastError = err;
      if (!isRetryableError(err)) {
        throw err;
      }
      // Fall back to next model if current model is overloaded, deprecated, or timed out
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini models are temporarily unavailable. Please try again.");
}
