import type { PlanTier } from "@/types/creator";

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  tagline: string;
  monthlyInr: number;
  yearlyInr: number;
  monthlyCredits: number;
  dailyCreditsCap: number;
  ideaBatchLimitDaily: number;
  ideaBatchLimitMonthly: number;
  scriptLimitDaily: number;
  scriptLimitMonthly: number;
  captionLimitDaily: number;
  captionLimitMonthly: number;
  features: string[];
  highlighted?: boolean;
}

export const AI_ACTION_CREDIT_COST = {
  idea_batch_generated: 3, // Generates 10 structured ideas
  script_generated: 2, // Generates full 6-part script
  script_transformed: 1, // Translate / rewrite / change tone
  caption_generated: 1, // Generates 3 variations + hashtags + YT metadata
} as const;

export const PLAN_CATALOG: Record<PlanTier, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    tagline: "Controlled beta starter tier for testing Indian creator workflows.",
    monthlyInr: 0,
    yearlyInr: 0,
    monthlyCredits: 30,
    dailyCreditsCap: 12,
    ideaBatchLimitDaily: 3,
    ideaBatchLimitMonthly: 10,
    scriptLimitDaily: 4,
    scriptLimitMonthly: 12,
    captionLimitDaily: 6,
    captionLimitMonthly: 20,
    features: [
      "30 AI generation credits / month (12/day cap)",
      "10-idea batches in Hindi, English & Marathi",
      "6-section Reels, Shorts & YouTube scripts",
      "3 caption variations + YouTube metadata",
      "Content Planning Calendar (Month / Week / Day)",
    ],
  },
  creator: {
    id: "creator",
    name: "Creator",
    tagline: "Built for solo creators publishing 4–7x/week across platforms.",
    monthlyInr: 499,
    yearlyInr: 399,
    monthlyCredits: 300,
    dailyCreditsCap: 60,
    ideaBatchLimitDaily: 15,
    ideaBatchLimitMonthly: 80,
    scriptLimitDaily: 20,
    scriptLimitMonthly: 120,
    captionLimitDaily: 30,
    captionLimitMonthly: 200,
    highlighted: true,
    features: [
      "300 AI generation credits / month (60/day cap)",
      "Priority Hindi, English & Marathi generation",
      "Script translation, tone shift & AI rewrites",
      "Unlimited Saved Content & Calendar planning",
      "Usage history export & priority beta support",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "For high-volume Indian creators, educators & small studio teams.",
    monthlyInr: 1499,
    yearlyInr: 1199,
    monthlyCredits: 1200,
    dailyCreditsCap: 200,
    ideaBatchLimitDaily: 50,
    ideaBatchLimitMonthly: 350,
    scriptLimitDaily: 60,
    scriptLimitMonthly: 500,
    captionLimitDaily: 100,
    captionLimitMonthly: 800,
    features: [
      "1,200 AI generation credits / month (200/day cap)",
      "High-volume idea, script & caption packs",
      "Multi-platform campaign planning calendar",
      "Detailed monthly credit usage breakdown",
      "Early access to new Indian regional languages",
    ],
  },
};

export function normalizePlanTier(raw: unknown): PlanTier {
  if (raw === "free" || raw === "creator" || raw === "pro") {
    return raw;
  }
  if (raw === "creator_pro") return "creator";
  if (raw === "studio") return "pro";
  return "free";
}
