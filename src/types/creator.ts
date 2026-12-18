export type Platform =
  | "Instagram"
  | "YouTube"
  | "Facebook"
  | "LinkedIn"
  | "X";

export type ContentCategory = "idea" | "script" | "caption";

export type ContentStatus = "Draft" | "Ready" | "Scheduled" | "Published";

export type CalendarStatus = "Idea" | "Draft" | "Ready" | "Published";

export type CreatorLanguage =
  | "Hinglish"
  | "English"
  | "Hindi"
  | "Tamil"
  | "Telugu"
  | "Marathi"
  | "Bengali";

export interface CreatorProfile {
  name: string;
  handle: string;
  email: string;
  niche: string;
  city: string;
  primaryLanguage: CreatorLanguage;
  platforms: Platform[];
  audience: string;
  contentStyle: string;
  postingFrequency: string;
  postingGoalPerWeek: number;
  onboardingCompleted: boolean;
}

export interface ContentIdea {
  id: string;
  title: string;
  description: string;
  targetAudience: string;
  hook: string;
  platform: Platform;
  format: string;
  niche: string;
  language: string;
  contentType?: string;
  angle: string;
  isSaved?: boolean;
  isPreviewSample?: boolean;
  createdAt: string;
}

export type PlanTier = "free" | "creator" | "pro";

export interface CreditQuotaSummary {
  planTier: PlanTier;
  planName: string;
  monthlyCreditsUsed: number;
  monthlyCreditsLimit: number;
  dailyCreditsUsed: number;
  dailyCreditsLimit: number;
  remainingCreditsThisMonth: number;
  remainingCreditsToday: number;
}

export interface UsageHistoryItem {
  id: string;
  actionType: string;
  platform: string | null;
  creditsUsed: number;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface FeedbackItem {
  id: string;
  category: string;
  rating: number;
  pageContext: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface PaymentIntentItem {
  id: string;
  targetPlan: "creator" | "pro";
  billingCycle: "monthly" | "yearly";
  amountInr: number;
  currency: string;
  provider: string;
  idempotencyKey: string;
  status: string;
  createdAt: string;
}

export interface IdeaUsageQuota {
  planTier: PlanTier;
  dailyUsed: number;
  dailyLimit: number;
  monthlyUsed: number;
  monthlyLimit: number;
  remainingToday: number;
  remainingThisMonth: number;
}

export type ScriptFormat =
  | "Instagram Reel"
  | "YouTube Short"
  | "YouTube long video";

export interface GeneratedScript {
  id: string;
  title: string;
  topic?: string;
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
  estimatedDuration: string;
  status: ContentStatus;
  isSaved?: boolean;
  isPreviewSample?: boolean;
  createdAt: string;
}

export interface ScriptUsageQuota {
  planTier: PlanTier;
  dailyUsed: number;
  dailyLimit: number;
  monthlyUsed: number;
  monthlyLimit: number;
  remainingToday: number;
  remainingThisMonth: number;
}

export interface GeneratedCaption {
  id: string;
  topic: string;
  platform: Platform;
  tone: string;
  language: string;
  audience: string;
  keywords: string;
  captionText: string;
  captionVariations: string[];
  hashtags: string[];
  cta: string;
  youtubeTitle: string;
  youtubeDescription: string;
  isSaved?: boolean;
  isPreviewSample?: boolean;
  createdAt: string;
}

export interface CaptionUsageQuota {
  planTier: PlanTier;
  dailyUsed: number;
  dailyLimit: number;
  monthlyUsed: number;
  monthlyLimit: number;
  remainingToday: number;
  remainingThisMonth: number;
}

export interface CalendarPost {
  id: string;
  title: string;
  platform: Platform;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  contentType: "Reel" | "YouTube Short" | "Long Video" | "Carousel" | "Post";
  status: CalendarStatus;
  caption: string;
  scriptId?: string;
  scriptTitle?: string;
  notes?: string;
  isPreviewSample?: boolean;
}

export interface SavedContentItem {
  id: string;
  sourceId: string;
  title: string;
  category: ContentCategory;
  platform: Platform;
  language: CreatorLanguage;
  status: ContentStatus;
  previewText: string;
  fullText: string;
  tags: string[];
  isPreviewSample?: boolean;
  savedAt: string;
}

export type AsyncViewMode = "ready" | "loading" | "empty" | "error";
