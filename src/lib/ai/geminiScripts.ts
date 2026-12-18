import "server-only";
import { Type } from "@google/genai";
import { generateStructuredJsonWithGemini } from "@/lib/ai/geminiClient";
import { getLanguageDefinition } from "@/lib/languages/registry";
import { Platform, ScriptFormat } from "@/types/creator";

export interface GeminiScriptInput {
  topic: string;
  platform: Platform;
  format: ScriptFormat;
  videoDuration: string;
  language: string;
  niche: string;
  targetAudience: string;
  tone: string;
  anotherVersion?: boolean;
  previousHook?: string;
}

export interface StructuredScriptOutput {
  title: string;
  hook: string;
  introduction: string;
  body: string[];
  exampleOrStory: string;
  conclusion: string;
  cta: string;
  estimatedDuration: string;
}

export interface GeminiScriptTransformInput {
  action: "translate" | "rewrite" | "change_tone";
  targetLanguage?: string;
  targetTone?: string;
  rewriteInstruction?: string;
  script: {
    title: string;
    platform: Platform;
    format: ScriptFormat;
    videoDuration: string;
    language: string;
    niche: string;
    targetAudience: string;
    tone: string;
    hook: string;
    introduction: string;
    body: string[];
    exampleOrStory: string;
    conclusion: string;
    cta: string;
  };
}

const SCRIPT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, nullable: false },
    hook: { type: Type.STRING, nullable: false },
    introduction: { type: Type.STRING, nullable: false },
    body: {
      type: Type.ARRAY,
      minItems: "3",
      maxItems: "7",
      items: { type: Type.STRING },
    },
    exampleOrStory: { type: Type.STRING, nullable: false },
    conclusion: { type: Type.STRING, nullable: false },
    cta: { type: Type.STRING, nullable: false },
    estimatedDuration: { type: Type.STRING, nullable: false },
  },
  required: [
    "title",
    "hook",
    "introduction",
    "body",
    "exampleOrStory",
    "conclusion",
    "cta",
    "estimatedDuration",
  ],
};

function parseScriptJson(text: string): StructuredScriptOutput {
  let parsed: Partial<StructuredScriptOutput>;
  try {
    parsed = JSON.parse(text) as Partial<StructuredScriptOutput>;
  } catch {
    throw new Error("Failed to parse Gemini JSON script output.");
  }

  return {
    title: String(parsed.title ?? "").trim(),
    hook: String(parsed.hook ?? "").trim(),
    introduction: String(parsed.introduction ?? "").trim(),
    body: Array.isArray(parsed.body)
      ? parsed.body.map((b) => String(b).trim()).filter(Boolean)
      : [],
    exampleOrStory: String(parsed.exampleOrStory ?? "").trim(),
    conclusion: String(parsed.conclusion ?? "").trim(),
    cta: String(parsed.cta ?? "").trim(),
    estimatedDuration: String(parsed.estimatedDuration ?? "45 seconds").trim(),
  };
}

export async function generateScriptWithGemini(
  input: GeminiScriptInput
): Promise<{ script: StructuredScriptOutput; model: string }> {
  const langDef = getLanguageDefinition(input.language);

  const versionNote =
    input.anotherVersion && input.previousHook
      ? `\nIMPORTANT: Generate a completely fresh alternative version with a different opening angle and storytelling example. Do NOT reuse or paraphrase this previous hook:\n"${input.previousHook}"\n`
      : "";

  const formatGuidance =
    input.format === "YouTube long video"
      ? "Structure as an engaging long-form YouTube script with timestamped beats, clear narrative transitions, and high watch-time pacing."
      : input.format === "YouTube Short"
      ? "Structure as a crisp, fast-paced vertical YouTube Short under 60 seconds with punchy spoken lines and visual cues."
      : "Structure as a high-retention Instagram Reel with strong visual/camera cues in the first 3 seconds and conversational spoken flow.";

  const prompt = `You are a senior scriptwriter for Indian social media creators.
Write a complete, creator-ready video script tailored for India.

Creator Brief:
- Topic: ${input.topic}
- Platform: ${input.platform}
- Format: ${input.format} (${formatGuidance})
- Target Video Duration: ${input.videoDuration}
- Content Niche: ${input.niche}
- Target Audience: ${input.targetAudience}
- Preferred Language: ${langDef.label} (${langDef.nativeName})
- Tone: ${input.tone}
${versionNote}
Language Requirement:
${langDef.promptInstruction}

Return ALL 6 required script sections in valid JSON:
1. title: Crisp working video title in ${langDef.label}.
2. hook: Attention-grabbing opening hook (first 3-5 seconds) in ${langDef.label}.
3. introduction: Brief setup introducing the topic and why the viewer should stay till the end.
4. body: Array of 3 to 6 timestamped/labeled main script beats with spoken lines + visual/b-roll cues sized for ${input.videoDuration}.
5. exampleOrStory: A relatable Indian example, mini case study, or storytelling moment that makes the point stick.
6. conclusion: Memorable takeaway summarizing the core message.
7. cta: Natural, platform-specific Call To Action (comments, saves, follows, or subscribes).
8. estimatedDuration: Expected runtime matching "${input.videoDuration}".`;

  const { text, model } = await generateStructuredJsonWithGemini({
    prompt,
    temperature: input.anotherVersion ? 0.95 : 0.75,
    responseSchema: SCRIPT_RESPONSE_SCHEMA,
  });

  return {
    script: parseScriptJson(text),
    model,
  };
}

export async function transformScriptWithGemini(
  input: GeminiScriptTransformInput
): Promise<{ script: StructuredScriptOutput; model: string }> {
  const targetLang = input.targetLanguage || input.script.language;
  const targetTone = input.targetTone || input.script.tone;
  const langDef = getLanguageDefinition(targetLang);

  let taskDescription = "";
  if (input.action === "translate") {
    taskDescription = `Translate the entire script accurately and naturally into ${langDef.label} (${langDef.nativeName}) while preserving timestamps, visual cues, energy, and Indian cultural context.\n${langDef.promptInstruction}`;
  } else if (input.action === "change_tone") {
    taskDescription = `Adapt the entire script to a "${targetTone}" tone while keeping the same core topic, format (${input.script.format}), duration (${input.script.videoDuration}), and language (${langDef.label}).\n${langDef.promptInstruction}`;
  } else {
    taskDescription = `Rewrite the script for stronger retention, sharper phrasing, and smoother spoken delivery${
      input.rewriteInstruction
        ? ` following this creator note: "${input.rewriteInstruction}"`
        : ""
    }. Keep it in ${langDef.label} with a "${targetTone}" tone.\n${langDef.promptInstruction}`;
  }

  const prompt = `You are a senior script editor for Indian social media creators.
${taskDescription}

Source Script JSON:
${JSON.stringify(
  {
    title: input.script.title,
    hook: input.script.hook,
    introduction: input.script.introduction,
    body: input.script.body,
    exampleOrStory: input.script.exampleOrStory,
    conclusion: input.script.conclusion,
    cta: input.script.cta,
    estimatedDuration: input.script.videoDuration,
  },
  null,
  2
)}

Return the updated script with ALL 6 sections in the exact JSON schema.`;

  const { text, model } = await generateStructuredJsonWithGemini({
    prompt,
    temperature: 0.7,
    responseSchema: SCRIPT_RESPONSE_SCHEMA,
  });

  return {
    script: parseScriptJson(text),
    model,
  };
}
