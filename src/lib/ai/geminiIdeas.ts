import "server-only";
import { Type } from "@google/genai";
import {
  generateStructuredJsonWithGemini,
  isGeminiConfigured,
} from "@/lib/ai/geminiClient";
import { getLanguageDefinition } from "@/lib/languages/registry";
import { Platform } from "@/types/creator";

export { isGeminiConfigured };

export interface GeminiIdeaGenerationInput {
  niche: string;
  topic: string;
  platform: Platform;
  targetAudience: string;
  language: string;
  contentType: string;
  regenerate?: boolean;
  previousTitles?: string[];
}

export interface GeneratedIdeaCandidate {
  title: string;
  description: string;
  targetAudience: string;
  hook: string;
  platform: Platform;
  format: string;
}

function normalizePlatform(value: string, fallback: Platform): Platform {
  const allowed: Platform[] = [
    "Instagram",
    "YouTube",
    "Facebook",
    "LinkedIn",
    "X",
  ];
  const match = allowed.find(
    (p) => p.toLowerCase() === value.trim().toLowerCase()
  );
  return match ?? fallback;
}

export async function generateTenIdeasWithGemini(
  input: GeminiIdeaGenerationInput
): Promise<{ ideas: GeneratedIdeaCandidate[]; model: string }> {
  const langDef = getLanguageDefinition(input.language);

  const avoidList =
    input.regenerate && input.previousTitles && input.previousTitles.length > 0
      ? `\nAvoid repeating or closely paraphrasing these previously generated titles:\n${input.previousTitles
          .map((t, i) => `${i + 1}. ${t}`)
          .join("\n")}\n`
      : "";

  const prompt = `You are a senior content strategist for Indian social media creators.
Generate EXACTLY 10 distinct, high-retention content ideas tailored for India.

Creator Brief:
- Creator Niche: ${input.niche}
- Topic: ${input.topic}
- Primary Platform: ${input.platform}
- Target Audience: ${input.targetAudience}
- Preferred Language: ${langDef.label} (${langDef.nativeName})
- Content Type: ${input.contentType}
- Mode: ${input.regenerate ? "REGENERATE with completely fresh angles, formats, and hooks" : "INITIAL GENERATION"}
${avoidList}
Language Requirement:
${langDef.promptInstruction}

Requirements for EACH of the 10 ideas:
1. title: Clear, scroll-stopping content title in ${langDef.label}.
2. description: 2-3 sentence actionable content description explaining what to show, cover, and deliver.
3. targetAudience: Specific segment of "${input.targetAudience}" that will resonate most with this angle.
4. hook: Opening 3-second hook / first line in ${langDef.label} designed to stop scrolling.
5. platform: Best-fit platform ("${input.platform}" primarily, or a strong secondary Indian platform from Instagram, YouTube, Facebook, LinkedIn, X when cross-posting fits).
6. format: Specific content format aligned with "${input.contentType}" (e.g., "Instagram Reel (45s)", "YouTube Short (55s)", "6-Slide Carousel", "YouTube Deep-Dive (8m)").

Return valid JSON containing an array of exactly 10 items.`;

  const { text, model } = await generateStructuredJsonWithGemini({
    prompt,
    temperature: input.regenerate ? 1.0 : 0.8,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        ideas: {
          type: Type.ARRAY,
          minItems: "10",
          maxItems: "10",
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, nullable: false },
              description: { type: Type.STRING, nullable: false },
              targetAudience: { type: Type.STRING, nullable: false },
              hook: { type: Type.STRING, nullable: false },
              platform: {
                type: Type.STRING,
                enum: ["Instagram", "YouTube", "Facebook", "LinkedIn", "X"],
                nullable: false,
              },
              format: { type: Type.STRING, nullable: false },
            },
            required: [
              "title",
              "description",
              "targetAudience",
              "hook",
              "platform",
              "format",
            ],
          },
        },
      },
      required: ["ideas"],
    },
  });

  let parsed: { ideas?: Array<Record<string, unknown>> };
  try {
    parsed = JSON.parse(text) as { ideas?: Array<Record<string, unknown>> };
  } catch {
    throw new Error("Failed to parse Gemini JSON output. Please regenerate.");
  }

  const rawIdeas = Array.isArray(parsed.ideas) ? parsed.ideas : [];
  if (rawIdeas.length === 0) {
    throw new Error("Gemini did not return any ideas. Please try again.");
  }

  const normalized = rawIdeas.slice(0, 10).map((item) => ({
    title: String(item.title ?? "").trim(),
    description: String(item.description ?? "").trim(),
    targetAudience: String(item.targetAudience ?? input.targetAudience).trim(),
    hook: String(item.hook ?? "").trim(),
    platform: normalizePlatform(String(item.platform ?? ""), input.platform),
    format: String(item.format ?? input.contentType).trim(),
  }));

  return { ideas: normalized, model };
}
