import { z } from "zod";
import { ACTIVE_IDEA_LANGUAGE_LABELS } from "@/lib/languages/registry";

export const PLATFORM_VALUES = [
  "Instagram",
  "YouTube",
  "Facebook",
  "LinkedIn",
  "X",
] as const;

export const LANGUAGE_VALUES = [
  "Hinglish",
  "English",
  "Hindi",
  "Tamil",
  "Telugu",
  "Marathi",
  "Bengali",
] as const;

export const STATUS_VALUES = [
  "Draft",
  "Ready",
  "Scheduled",
  "Published",
] as const;

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Creator name must be at least 2 characters.")
    .max(80, "Creator name must be under 80 characters."),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be under 72 characters."),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const resetPasswordRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export const updatePasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(72, "Password must be under 72 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const creatorPreferencesSchema = z.object({
  creatorName: z
    .string()
    .trim()
    .min(2, "Creator name must be at least 2 characters.")
    .max(80, "Creator name must be under 80 characters."),
  handle: z
    .string()
    .trim()
    .max(60, "Handle must be under 60 characters.")
    .optional()
    .default(""),
  city: z
    .string()
    .trim()
    .max(80, "City must be under 80 characters.")
    .optional()
    .default("India"),
  niche: z
    .string()
    .trim()
    .min(2, "Please choose or enter your content niche.")
    .max(100, "Niche must be under 100 characters."),
  platforms: z
    .array(z.enum(PLATFORM_VALUES))
    .min(1, "Select at least one social platform."),
  preferredLanguage: z.enum(LANGUAGE_VALUES),
  audience: z
    .string()
    .trim()
    .min(2, "Describe your target audience.")
    .max(160, "Target audience description must be under 160 characters."),
  contentStyle: z
    .string()
    .trim()
    .min(2, "Select or enter your content style.")
    .max(100, "Content style must be under 100 characters."),
  postingFrequency: z
    .string()
    .trim()
    .min(2, "Choose your posting frequency.")
    .max(60, "Posting frequency must be under 60 characters."),
});

export const CONTENT_TYPE_VALUES = [
  "Short-form Video (Reel / Short)",
  "Long-form Video (YouTube)",
  "Carousel / Educational Slides",
  "Story / Behind-the-Scenes",
  "Text Post / Thread",
] as const;

export const ideaInputSchema = z.object({
  niche: z
    .string()
    .trim()
    .min(2, "Creator niche must be at least 2 characters.")
    .max(100, "Creator niche must be under 100 characters."),
  topic: z
    .string()
    .trim()
    .min(3, "Topic must be at least 3 characters.")
    .max(160, "Topic must be under 160 characters."),
  platform: z.enum(PLATFORM_VALUES),
  targetAudience: z
    .string()
    .trim()
    .min(3, "Target audience must be at least 3 characters.")
    .max(180, "Target audience must be under 180 characters."),
  language: z.enum(ACTIVE_IDEA_LANGUAGE_LABELS),
  contentType: z.enum(CONTENT_TYPE_VALUES),
  regenerate: z.boolean().optional().default(false),
  previousTitles: z.array(z.string().max(200)).max(20).optional().default([]),
});

export const saveIdeaSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(2).max(1000),
  targetAudience: z.string().trim().min(2).max(200),
  hook: z.string().trim().min(2).max(500),
  platform: z.enum(PLATFORM_VALUES),
  format: z.string().trim().min(2).max(120),
  niche: z.string().trim().min(2).max(120),
  language: z.string().trim().min(2).max(60),
  contentType: z.string().trim().max(120).optional().default(""),
});

export const SCRIPT_FORMAT_VALUES = [
  "Instagram Reel",
  "YouTube Short",
  "YouTube long video",
] as const;

export const SCRIPT_TONE_VALUES = [
  "Crisp & Relatable",
  "Educational & Clear",
  "High-Energy Storyteller",
  "Calm & Trustworthy",
  "Bold & Opinionated",
  "Humorous & Witty",
] as const;

export const scriptGenerateSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(3, "Topic must be at least 3 characters.")
    .max(200, "Topic must be under 200 characters."),
  platform: z.enum(PLATFORM_VALUES),
  format: z.enum(SCRIPT_FORMAT_VALUES),
  videoDuration: z
    .string()
    .trim()
    .min(2, "Specify a video duration.")
    .max(40, "Duration must be under 40 characters."),
  language: z.enum(ACTIVE_IDEA_LANGUAGE_LABELS),
  niche: z
    .string()
    .trim()
    .min(2, "Content niche must be at least 2 characters.")
    .max(100, "Content niche must be under 100 characters."),
  targetAudience: z
    .string()
    .trim()
    .min(3, "Target audience must be at least 3 characters.")
    .max(180, "Target audience must be under 180 characters."),
  tone: z.string().trim().min(2).max(80),
  anotherVersion: z.boolean().optional().default(false),
  previousHook: z.string().max(400).optional(),
  ideaId: z.string().uuid().optional(),
});

export const scriptTransformSchema = z.object({
  action: z.enum(["translate", "rewrite", "change_tone"]),
  targetLanguage: z.enum(ACTIVE_IDEA_LANGUAGE_LABELS).optional(),
  targetTone: z.string().trim().min(2).max(80).optional(),
  rewriteInstruction: z.string().trim().max(200).optional(),
  script: z.object({
    title: z.string().trim().min(2).max(200),
    platform: z.enum(PLATFORM_VALUES),
    format: z.enum(SCRIPT_FORMAT_VALUES),
    videoDuration: z.string().trim().min(2).max(40),
    language: z.string().trim().min(2).max(60),
    niche: z.string().trim().min(2).max(120),
    targetAudience: z.string().trim().min(2).max(200),
    tone: z.string().trim().min(2).max(80),
    hook: z.string().trim().min(2).max(800),
    introduction: z.string().trim().min(2).max(1500),
    body: z.array(z.string().trim().min(1).max(1500)).min(1).max(12),
    exampleOrStory: z.string().trim().min(2).max(2000),
    conclusion: z.string().trim().min(2).max(1500),
    cta: z.string().trim().min(2).max(800),
  }),
});

export const saveScriptSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(200),
  platform: z.enum(PLATFORM_VALUES),
  format: z.enum(SCRIPT_FORMAT_VALUES),
  videoDuration: z.string().trim().min(2).max(40),
  language: z.string().trim().min(2).max(60),
  niche: z.string().trim().min(2).max(120),
  targetAudience: z.string().trim().min(2).max(200),
  tone: z.string().trim().min(2).max(80),
  hook: z.string().trim().min(2).max(800),
  introduction: z.string().trim().min(2).max(1500),
  body: z.array(z.string().trim().min(1).max(1500)).min(1).max(12),
  exampleOrStory: z.string().trim().min(2).max(2000),
  conclusion: z.string().trim().min(2).max(1500),
  cta: z.string().trim().min(2).max(800),
  status: z.enum(STATUS_VALUES).optional().default("Ready"),
  ideaId: z.string().uuid().optional(),
});

export const captionGenerateSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(3, "Post topic must be at least 3 characters.")
    .max(300, "Post topic must be under 300 characters."),
  platform: z.enum(PLATFORM_VALUES),
  language: z.enum(ACTIVE_IDEA_LANGUAGE_LABELS),
  tone: z.string().trim().min(2).max(80),
  audience: z
    .string()
    .trim()
    .min(3, "Target audience must be at least 3 characters.")
    .max(180, "Target audience must be under 180 characters."),
  keywords: z
    .string()
    .trim()
    .max(200, "Keywords must be under 200 characters.")
    .optional()
    .default(""),
  regenerate: z.boolean().optional().default(false),
  previousVariations: z.array(z.string().max(1500)).max(6).optional().default([]),
});

export const saveCaptionSchema = z.object({
  id: z.string().uuid().optional(),
  topic: z.string().trim().min(2).max(300),
  platform: z.enum(PLATFORM_VALUES),
  language: z.string().trim().min(2).max(60),
  tone: z.string().trim().min(2).max(80),
  audience: z.string().trim().max(200).optional().default(""),
  keywords: z.string().trim().max(250).optional().default(""),
  captionVariations: z
    .array(z.string().trim().min(2).max(2000))
    .min(1)
    .max(5),
  hashtags: z.array(z.string().trim().min(2).max(80)).max(25),
  cta: z.string().trim().min(2).max(600),
  youtubeTitle: z.string().trim().min(2).max(160),
  youtubeDescription: z.string().trim().min(2).max(4000),
});

export const CALENDAR_STATUS_VALUES = [
  "Idea",
  "Draft",
  "Ready",
  "Published",
] as const;

export const calendarInputSchema = z.object({
  id: z.string().uuid().optional(),
  title: z
    .string()
    .trim()
    .min(3, "Post title must be at least 3 characters.")
    .max(160, "Post title must be under 160 characters."),
  platform: z.enum(PLATFORM_VALUES),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Scheduled date must be in YYYY-MM-DD format."),
  timeSlot: z.string().trim().min(2).max(40).optional().default("07:30 PM IST"),
  contentType: z.enum([
    "Reel",
    "YouTube Short",
    "Long Video",
    "Carousel",
    "Post",
  ]),
  status: z.enum(CALENDAR_STATUS_VALUES).optional().default("Idea"),
  caption: z.string().trim().max(3000).optional().default(""),
  scriptId: z.string().uuid().nullable().optional(),
  scriptTitle: z.string().trim().max(200).optional().default(""),
  notes: z.string().trim().max(300).optional(),
});

export const calendarStatusSchema = z.object({
  id: z.string().uuid("Invalid calendar entry ID."),
  status: z.enum(CALENDAR_STATUS_VALUES),
});

export const toggleSavedSchema = z.object({
  category: z.enum(["idea", "script", "caption"]),
  id: z.string().uuid("Invalid item ID."),
  isSaved: z.boolean(),
});

export const checkoutIntentSchema = z.object({
  targetPlan: z.enum(["creator", "pro"]),
  billingCycle: z.enum(["monthly", "yearly"]),
  idempotencyKey: z
    .string()
    .trim()
    .min(12, "Idempotency key is required.")
    .max(120, "Idempotency key is too long."),
});

export const FEEDBACK_CATEGORIES = [
  "Bug",
  "Feature Request",
  "AI Quality",
  "UX",
  "Pricing",
  "Other",
] as const;

export const feedbackSchema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES),
  rating: z.number().int().min(1).max(5),
  pageContext: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .optional()
    .default("/dashboard"),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters of feedback.")
    .max(2000, "Feedback message must be under 2000 characters."),
});
