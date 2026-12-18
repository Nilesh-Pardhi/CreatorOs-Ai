/**
 * Extensible Language Registry for CreatorOS AI.
 *
 * Initial active Idea Generator languages: Hindi, English, Marathi.
 * Future Indian languages (Tamil, Telugu, Bengali, Gujarati, Kannada,
 * Malayalam, Punjabi, Hinglish, etc.) can be enabled simply by adding an entry
 * or flipping `enabledForIdeaGenerator: true` — without touching UI or API logic.
 */

export interface LanguageDefinition {
  code: string;
  label: string;
  nativeName: string;
  scriptNote: string;
  promptInstruction: string;
  enabledForIdeaGenerator: boolean;
}

export const INDIAN_LANGUAGE_REGISTRY: LanguageDefinition[] = [
  {
    code: "hi",
    label: "Hindi",
    nativeName: "हिन्दी",
    scriptNote: "Natural conversational Hindi (Devanagari with everyday creator terms)",
    promptInstruction:
      "Write titles, descriptions, and hooks in natural, conversational Hindi (Devanagari script, keeping common modern creator/platform terms like Reel, UPI, AI natural where Indian creators normally use them).",
    enabledForIdeaGenerator: true,
  },
  {
    code: "en",
    label: "English",
    nativeName: "English (India)",
    scriptNote: "Crisp Indian English tailored for metro & pan-India audiences",
    promptInstruction:
      "Write in clear, punchy Indian English tailored to Indian cultural context, ₹ pricing, and local examples.",
    enabledForIdeaGenerator: true,
  },
  {
    code: "mr",
    label: "Marathi",
    nativeName: "मराठी",
    scriptNote: "Natural spoken Marathi (Devanagari) for Maharashtra creators",
    promptInstruction:
      "Write titles, descriptions, and hooks in natural, engaging spoken Marathi (Devanagari script) that resonates with Marathi-speaking audiences across Maharashtra.",
    enabledForIdeaGenerator: true,
  },
  // --- Ready-to-enable future Indian languages ---
  {
    code: "hinglish",
    label: "Hinglish",
    nativeName: "Hinglish (Roman)",
    scriptNote: "Hindi-English mix in Roman script",
    promptInstruction:
      "Write in natural Hinglish (Roman script mixing Hindi and English the way young Indian creators speak on Reels and Shorts).",
    enabledForIdeaGenerator: false,
  },
  {
    code: "ta",
    label: "Tamil",
    nativeName: "தமிழ்",
    scriptNote: "Conversational Tamil script",
    promptInstruction:
      "Write in natural conversational Tamil script suited for Tamil Nadu creators.",
    enabledForIdeaGenerator: false,
  },
  {
    code: "te",
    label: "Telugu",
    nativeName: "తెలుగు",
    scriptNote: "Conversational Telugu script",
    promptInstruction:
      "Write in natural conversational Telugu script suited for Andhra Pradesh & Telangana creators.",
    enabledForIdeaGenerator: false,
  },
  {
    code: "bn",
    label: "Bengali",
    nativeName: "বাংলা",
    scriptNote: "Conversational Bengali script",
    promptInstruction:
      "Write in natural conversational Bengali script suited for West Bengal creators.",
    enabledForIdeaGenerator: false,
  },
  {
    code: "gu",
    label: "Gujarati",
    nativeName: "ગુજરાતી",
    scriptNote: "Conversational Gujarati script",
    promptInstruction:
      "Write in natural conversational Gujarati script suited for Gujarat creators.",
    enabledForIdeaGenerator: false,
  },
];

export const ACTIVE_IDEA_LANGUAGES = INDIAN_LANGUAGE_REGISTRY.filter(
  (lang) => lang.enabledForIdeaGenerator
);

export const ACTIVE_IDEA_LANGUAGE_LABELS = ACTIVE_IDEA_LANGUAGES.map(
  (lang) => lang.label
) as [string, ...string[]];

export function getLanguageDefinition(labelOrCode: string): LanguageDefinition {
  const normalized = labelOrCode.trim().toLowerCase();
  const found = INDIAN_LANGUAGE_REGISTRY.find(
    (lang) =>
      lang.label.toLowerCase() === normalized ||
      lang.code.toLowerCase() === normalized
  );
  return found ?? INDIAN_LANGUAGE_REGISTRY[1]; // Default to English if unknown
}
