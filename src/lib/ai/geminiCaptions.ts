import "server-only";
import { Type } from "@google/genai";
import { generateStructuredJsonWithGemini } from "@/lib/ai/geminiClient";
import { getLanguageDefinition } from "@/lib/languages/registry";
import { Platform } from "@/types/creator";

export interface GeminiCaptionInput {
  topic: string;
  platform: Platform;
  language: string;
  tone: string;
  audience: string;
  keywords?: string;
  regenerate?: boolean;
  previousVariations?: string[];
}

export interface StructuredCaptionOutput {
  captionVariations: string[];
  hashtags: string[];
  cta: string;
  youtubeTitle: string;
  youtubeDescription: string;
}

export async function generateCaptionsWithGemini(
  input: GeminiCaptionInput
): Promise<{ result: StructuredCaptionOutput; model: string }> {
  const langDef = getLanguageDefinition(input.language);

  const avoidNote =
    input.regenerate &&
    input.previousVariations &&
    input.previousVariations.length > 0
      ? `\nGenerate fresh caption variations that take different angles from these previous drafts:\n${input.previousVariations
          .map((v, i) => `${i + 1}. ${v}`)
          .join("\n")}\n`
      : "";

  const prompt = `You are a practical social media copywriter for Indian creators.
Generate a complete caption, hashtag, and YouTube metadata pack based on the brief below.

Creator Brief:
- Post Topic: ${input.topic}
- Primary Platform: ${input.platform}
- Preferred Language: ${langDef.label} (${langDef.nativeName})
- Tone: ${input.tone}
- Target Audience: ${input.audience}
- Keywords to incorporate naturally: ${input.keywords?.trim() || "None specified"}
${avoidNote}
Language Requirement:
${langDef.promptInstruction}

STRICT INTEGRITY RULES:
- Do NOT promise viral reach, guaranteed views, or algorithm boosts.
- Do NOT fabricate trending scores, search volume numbers, or fake statistics.
- Keep hashtags descriptive, topic-specific, and relevant to Indian audiences on ${input.platform} (each starting with #).

Required JSON Output:
1. captionVariations: Array of EXACTLY 3 distinct caption variations in ${langDef.label} matching the "${input.tone}" tone:
   - Variation 1: Short & punchy hook-led caption
   - Variation 2: Story / relatable context caption
   - Variation 3: Educational / conversation-starter caption
2. hashtags: Array of 8 to 12 relevant, topic-focused hashtags (no misleading "guaranteed viral" tags).
3. cta: One clear, natural Call To Action in ${langDef.label} encouraging authentic comments, saves, or shares.
4. youtubeTitle: Clear, searchable YouTube title (max 85 characters) in ${langDef.label} weaving in core keywords honestly without fake clickbait claims.
5. youtubeDescription: Structured YouTube video description in ${langDef.label} summarizing the topic, naturally using keywords, and ending with a clear CTA.`;

  const { text, model } = await generateStructuredJsonWithGemini({
    prompt,
    temperature: input.regenerate ? 0.95 : 0.75,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        captionVariations: {
          type: Type.ARRAY,
          minItems: "3",
          maxItems: "3",
          items: { type: Type.STRING },
        },
        hashtags: {
          type: Type.ARRAY,
          minItems: "6",
          maxItems: "14",
          items: { type: Type.STRING },
        },
        cta: { type: Type.STRING, nullable: false },
        youtubeTitle: { type: Type.STRING, nullable: false },
        youtubeDescription: { type: Type.STRING, nullable: false },
      },
      required: [
        "captionVariations",
        "hashtags",
        "cta",
        "youtubeTitle",
        "youtubeDescription",
      ],
    },
  });

  let parsed: Partial<StructuredCaptionOutput>;
  try {
    parsed = JSON.parse(text) as Partial<StructuredCaptionOutput>;
  } catch {
    throw new Error("Failed to parse Gemini JSON caption output.");
  }

  const variations = Array.isArray(parsed.captionVariations)
    ? parsed.captionVariations.map((c) => String(c).trim()).filter(Boolean)
    : [];

  if (variations.length === 0) {
    throw new Error("Gemini did not return caption variations. Please try again.");
  }

  const hashtags = Array.isArray(parsed.hashtags)
    ? parsed.hashtags
        .map((h) => {
          const clean = String(h).trim().replace(/\s+/g, "");
          return clean.startsWith("#") ? clean : `#${clean}`;
        })
        .filter((h) => h.length > 1)
    : [];

  return {
    result: {
      captionVariations: variations.slice(0, 3),
      hashtags,
      cta: String(parsed.cta ?? "").trim(),
      youtubeTitle: String(parsed.youtubeTitle ?? "").trim(),
      youtubeDescription: String(parsed.youtubeDescription ?? "").trim(),
    },
    model,
  };
}
