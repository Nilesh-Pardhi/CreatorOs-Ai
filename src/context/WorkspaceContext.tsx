"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_CREATOR_PROFILE,
  PREVIEW_CALENDAR_POSTS,
  PREVIEW_CAPTIONS,
  PREVIEW_IDEAS,
  PREVIEW_SCRIPTS,
} from "@/data/previewData";
import {
  CalendarPost,
  CalendarStatus,
  CaptionUsageQuota,
  ContentCategory,
  ContentIdea,
  CreatorLanguage,
  CreatorProfile,
  CreditQuotaSummary,
  GeneratedCaption,
  GeneratedScript,
  IdeaUsageQuota,
  PlanTier,
  Platform,
  SavedContentItem,
  ScriptFormat,
  ScriptUsageQuota,
} from "@/types/creator";

interface WorkspaceState {
  profile: CreatorProfile;
  subscriptionTier: PlanTier;
  creditQuota: CreditQuotaSummary | null;
  ideaQuota: IdeaUsageQuota | null;
  scriptQuota: ScriptUsageQuota | null;
  captionQuota: CaptionUsageQuota | null;
  ideas: ContentIdea[];
  scripts: GeneratedScript[];
  captions: GeneratedCaption[];
  calendarPosts: CalendarPost[];
  isPreviewMode: boolean;
  isHydrated: boolean;
  isAuthenticated: boolean;
  workspaceError: string | null;
}

interface SavePreferencesInput {
  creatorName: string;
  handle?: string;
  city?: string;
  niche: string;
  platforms: Platform[];
  preferredLanguage: CreatorLanguage;
  audience: string;
  contentStyle: string;
  postingFrequency: string;
}

export interface GenerateIdeaBatchInput {
  niche: string;
  topic: string;
  platform: Platform;
  targetAudience: string;
  language: string;
  contentType: string;
  regenerate?: boolean;
  previousTitles?: string[];
}

export interface GenerateScriptInput {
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

export interface TransformScriptInput {
  action: "translate" | "rewrite" | "change_tone";
  targetLanguage?: string;
  targetTone?: string;
  rewriteInstruction?: string;
  script: GeneratedScript;
}

export interface GenerateCaptionInput {
  topic: string;
  platform: Platform;
  language: string;
  tone: string;
  audience: string;
  keywords?: string;
  regenerate?: boolean;
  previousVariations?: string[];
}

export interface SaveCalendarPostInput {
  id?: string;
  title: string;
  platform: Platform;
  date: string;
  timeSlot: string;
  contentType: CalendarPost["contentType"];
  status: CalendarStatus;
  caption?: string;
  scriptId?: string | null;
  scriptTitle?: string;
  notes?: string;
}

interface WorkspaceContextValue extends WorkspaceState {
  savedItems: SavedContentItem[];
  refreshWorkspace: () => Promise<void>;
  savePreferences: (input: SavePreferencesInput) => Promise<void>;
  generateIdeaBatch: (
    input: GenerateIdeaBatchInput
  ) => Promise<{ ideas: ContentIdea[]; quota: IdeaUsageQuota }>;
  saveIdeaRecord: (idea: ContentIdea) => Promise<ContentIdea>;
  deleteIdeaRecord: (id: string) => Promise<void>;
  generateScriptDraft: (
    input: GenerateScriptInput
  ) => Promise<{ script: GeneratedScript; quota: ScriptUsageQuota }>;
  transformScriptDraft: (
    input: TransformScriptInput
  ) => Promise<{ script: GeneratedScript; quota: ScriptUsageQuota }>;
  saveScriptRecord: (script: GeneratedScript) => Promise<GeneratedScript>;
  deleteScriptRecord: (id: string) => Promise<void>;
  generateCaptionPack: (
    input: GenerateCaptionInput
  ) => Promise<{ caption: GeneratedCaption; quota: CaptionUsageQuota }>;
  saveCaptionRecord: (caption: GeneratedCaption) => Promise<GeneratedCaption>;
  deleteCaptionRecord: (id: string) => Promise<void>;
  saveCalendarPost: (input: SaveCalendarPostInput) => Promise<void>;
  updateCalendarPostStatus: (
    id: string,
    status: CalendarStatus
  ) => Promise<void>;
  removeCalendarPost: (id: string) => Promise<void>;
  toggleSavedItem: (
    category: ContentCategory,
    id: string,
    isSaved: boolean
  ) => Promise<void>;
  loadPreviewSamples: () => void;
  clearWorkspaceToEmpty: () => void;
  logout: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(
  undefined
);

function parseWeeklyGoal(freq: string): number {
  const match = freq.match(/\d+/);
  return match ? Math.min(14, Math.max(1, Number(match[0]))) : 5;
}

function normalizeScriptFormat(raw: unknown): ScriptFormat {
  if (
    raw === "Instagram Reel" ||
    raw === "YouTube Short" ||
    raw === "YouTube long video"
  ) {
    return raw;
  }
  if (typeof raw === "string" && raw.toLowerCase().includes("youtube")) {
    return raw.toLowerCase().includes("short")
      ? "YouTube Short"
      : "YouTube long video";
  }
  return "Instagram Reel";
}

function mapScriptRow(
  row: Record<string, unknown>,
  fallbackNiche: string,
  fallbackAudience: string
): GeneratedScript {
  const duration = String(
    row.video_duration || row.estimated_duration || "45 seconds"
  );
  return {
    id: String(row.id),
    title: String(row.title),
    platform: row.platform as Platform,
    format: normalizeScriptFormat(row.format),
    videoDuration: duration,
    tone: String(row.tone),
    language: String(row.language),
    niche: String(row.content_niche || fallbackNiche),
    targetAudience: String(row.target_audience || fallbackAudience),
    hook: String(row.hook),
    introduction: String(row.introduction ?? ""),
    body: Array.isArray(row.body) ? (row.body as string[]) : [],
    exampleOrStory: String(row.example_or_story ?? ""),
    conclusion: String(row.conclusion ?? ""),
    cta: String(row.cta),
    estimatedDuration: String(row.estimated_duration ?? duration),
    status: (row.status as GeneratedScript["status"]) ?? "Ready",
    isSaved: Boolean(row.is_saved),
    isPreviewSample: false,
    createdAt: String(row.created_at ?? "").slice(0, 10),
  };
}

function mapCaptionRow(
  row: Record<string, unknown>,
  fallbackAudience: string
): GeneratedCaption {
  const variations = Array.isArray(row.caption_variations)
    ? (row.caption_variations as string[]).filter(Boolean)
    : [];
  const mainCaption = String(row.caption_text ?? variations[0] ?? "");
  return {
    id: String(row.id),
    topic: String(row.topic),
    platform: row.platform as Platform,
    tone: String(row.tone),
    language: String(row.language),
    audience: String(row.audience || fallbackAudience),
    keywords: String(row.keywords ?? ""),
    captionText: mainCaption,
    captionVariations: variations.length > 0 ? variations : [mainCaption],
    hashtags: Array.isArray(row.hashtags) ? (row.hashtags as string[]) : [],
    cta: String(row.cta ?? ""),
    youtubeTitle: String(row.youtube_title ?? ""),
    youtubeDescription: String(row.youtube_description ?? ""),
    isSaved: Boolean(row.is_saved),
    isPreviewSample: false,
    createdAt: String(row.created_at ?? "").slice(0, 10),
  };
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WorkspaceState>({
    profile: DEFAULT_CREATOR_PROFILE,
    subscriptionTier: "free",
    creditQuota: null,
    ideaQuota: null,
    scriptQuota: null,
    captionQuota: null,
    ideas: [],
    scripts: [],
    captions: [],
    calendarPosts: [],
    isPreviewMode: false,
    isHydrated: false,
    isAuthenticated: false,
    workspaceError: null,
  });

  const refreshWorkspace = useCallback(async () => {
    try {
      const res = await fetch("/api/workspace", { cache: "no-store" });
      if (res.status === 401 || res.status === 503) {
        setState((prev) => ({
          ...prev,
          isHydrated: true,
          isAuthenticated: false,
          workspaceError: null,
        }));
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load workspace.");
      }

      const dbProfile = data.profile;
      const dbPrefs = data.preferences;
      const postingFrequency = dbPrefs?.posting_frequency ?? "5 posts / week";

      const mappedProfile: CreatorProfile = {
        name:
          dbPrefs?.creator_name ||
          dbProfile?.full_name ||
          data.user?.email?.split("@")[0] ||
          "Creator",
        handle: dbProfile?.handle || "@creator",
        email: dbProfile?.email || data.user?.email || "",
        niche: dbPrefs?.niche || "Tech & Personal Finance",
        city: dbProfile?.city || "India",
        primaryLanguage:
          (dbPrefs?.preferred_language as CreatorLanguage) || "Hinglish",
        platforms: (dbPrefs?.platforms as Platform[]) || ["Instagram", "YouTube"],
        audience:
          dbPrefs?.target_audience ||
          "Indian young professionals & creators (18-35)",
        contentStyle: dbPrefs?.content_style || "Educational & Relatable",
        postingFrequency,
        postingGoalPerWeek: parseWeeklyGoal(postingFrequency),
        onboardingCompleted: Boolean(dbProfile?.onboarding_completed),
      };

      const mappedIdeas: ContentIdea[] = (data.ideas ?? []).map(
        (row: Record<string, unknown>) => ({
          id: String(row.id),
          title: String(row.title),
          description: String(row.description || row.angle || ""),
          targetAudience: String(
            row.target_audience || mappedProfile.audience
          ),
          hook: String(row.hook),
          platform: row.platform as Platform,
          format: String(row.format),
          niche: String(row.niche),
          language: String(row.language),
          contentType: row.content_type ? String(row.content_type) : undefined,
          angle: String(row.angle ?? row.description ?? ""),
          isSaved: Boolean(row.is_saved),
          isPreviewSample: false,
          createdAt: String(row.created_at ?? "").slice(0, 10),
        })
      );

      const mappedScripts: GeneratedScript[] = (data.scripts ?? []).map(
        (row: Record<string, unknown>) =>
          mapScriptRow(row, mappedProfile.niche, mappedProfile.audience)
      );

      const mappedCaptions: GeneratedCaption[] = (data.captions ?? []).map(
        (row: Record<string, unknown>) =>
          mapCaptionRow(row, mappedProfile.audience)
      );

      const normalizeCalStatus = (val: unknown): CalendarStatus => {
        if (val === "Idea" || val === "Draft" || val === "Ready" || val === "Published") {
          return val;
        }
        return val === "Scheduled" ? "Ready" : "Idea";
      };

      const mappedCalendar: CalendarPost[] = (data.calendarPosts ?? []).map(
        (row: Record<string, unknown>) => ({
          id: String(row.id),
          title: String(row.title),
          platform: row.platform as Platform,
          date: String(row.scheduled_date),
          timeSlot: String(row.time_slot ?? "07:30 PM IST"),
          contentType: row.content_type as CalendarPost["contentType"],
          status: normalizeCalStatus(row.status),
          caption: String(row.caption ?? ""),
          scriptId: row.script_id ? String(row.script_id) : undefined,
          scriptTitle: row.script_title ? String(row.script_title) : undefined,
          notes: row.notes ? String(row.notes) : undefined,
          isPreviewSample: false,
        })
      );

      setState({
        profile: mappedProfile,
        subscriptionTier: (data.subscription?.plan_tier as PlanTier) ?? "free",
        creditQuota: data.creditQuota ?? null,
        ideaQuota: data.ideaQuota ?? null,
        scriptQuota: data.scriptQuota ?? null,
        captionQuota: data.captionQuota ?? null,
        ideas: mappedIdeas,
        scripts: mappedScripts,
        captions: mappedCaptions,
        calendarPosts: mappedCalendar,
        isPreviewMode: false,
        isHydrated: true,
        isAuthenticated: true,
        workspaceError: null,
      });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        isHydrated: true,
        workspaceError:
          err instanceof Error ? err.message : "Failed to load workspace.",
      }));
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => refreshWorkspace());
  }, [refreshWorkspace]);

  const savePreferences = useCallback(
    async (input: SavePreferencesInput) => {
      const res = await fetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save creator preferences.");
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const generateIdeaBatch = useCallback(
    async (input: GenerateIdeaBatchInput) => {
      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate content ideas.");
      }
      setState((prev) => ({
        ...prev,
        ideaQuota: data.quota ?? prev.ideaQuota,
        creditQuota: data.credits ?? prev.creditQuota,
      }));
      return {
        ideas: (data.ideas ?? []) as ContentIdea[],
        quota: data.quota as IdeaUsageQuota,
      };
    },
    []
  );

  const saveIdeaRecord = useCallback(
    async (idea: ContentIdea) => {
      const res = await fetch("/api/ideas", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: idea.title,
          description: idea.description,
          targetAudience: idea.targetAudience,
          hook: idea.hook,
          platform: idea.platform,
          format: idea.format,
          niche: idea.niche,
          language: idea.language,
          contentType: idea.contentType ?? "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save idea to Supabase.");
      }
      await refreshWorkspace();
      const row = data.idea as Record<string, unknown>;
      return {
        ...idea,
        id: String(row.id),
        isSaved: true,
        isPreviewSample: false,
      };
    },
    [refreshWorkspace]
  );

  const deleteIdeaRecord = useCallback(
    async (id: string) => {
      if (id.startsWith("idea-preview-") || id.startsWith("draft-")) {
        setState((prev) => ({
          ...prev,
          ideas: prev.ideas.filter((item) => item.id !== id),
        }));
        return;
      }

      const res = await fetch(`/api/ideas?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete idea.");
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const generateScriptDraft = useCallback(
    async (input: GenerateScriptInput) => {
      const res = await fetch("/api/scripts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate script.");
      }
      setState((prev) => ({
        ...prev,
        scriptQuota: data.quota ?? prev.scriptQuota,
        creditQuota: data.credits ?? prev.creditQuota,
      }));
      return {
        script: data.script as GeneratedScript,
        quota: data.quota as ScriptUsageQuota,
      };
    },
    []
  );

  const transformScriptDraft = useCallback(
    async (input: TransformScriptInput) => {
      const res = await fetch("/api/scripts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: input.action,
          targetLanguage: input.targetLanguage,
          targetTone: input.targetTone,
          rewriteInstruction: input.rewriteInstruction,
          script: {
            title: input.script.title,
            platform: input.script.platform,
            format: input.script.format,
            videoDuration: input.script.videoDuration,
            language: input.script.language,
            niche: input.script.niche,
            targetAudience: input.script.targetAudience,
            tone: input.script.tone,
            hook: input.script.hook,
            introduction: input.script.introduction,
            body: input.script.body,
            exampleOrStory: input.script.exampleOrStory,
            conclusion: input.script.conclusion,
            cta: input.script.cta,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to transform script.");
      }
      setState((prev) => ({
        ...prev,
        scriptQuota: data.quota ?? prev.scriptQuota,
        creditQuota: data.credits ?? prev.creditQuota,
      }));
      return {
        script: data.script as GeneratedScript,
        quota: data.quota as ScriptUsageQuota,
      };
    },
    []
  );

  const saveScriptRecord = useCallback(
    async (script: GeneratedScript) => {
      const isExistingUuid =
        !script.id.startsWith("draft-script-") &&
        !script.id.startsWith("script-preview-");

      const res = await fetch("/api/scripts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: isExistingUuid ? script.id : undefined,
          title: script.title,
          platform: script.platform,
          format: script.format,
          videoDuration: script.videoDuration,
          language: script.language,
          niche: script.niche,
          targetAudience: script.targetAudience,
          tone: script.tone,
          hook: script.hook,
          introduction: script.introduction,
          body: script.body,
          exampleOrStory: script.exampleOrStory,
          conclusion: script.conclusion,
          cta: script.cta,
          status: script.status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save script to Supabase.");
      }
      await refreshWorkspace();
      return mapScriptRow(
        data.script as Record<string, unknown>,
        script.niche,
        script.targetAudience
      );
    },
    [refreshWorkspace]
  );

  const deleteScriptRecord = useCallback(
    async (id: string) => {
      if (id.startsWith("script-preview-") || id.startsWith("draft-script-")) {
        setState((prev) => ({
          ...prev,
          scripts: prev.scripts.filter((s) => s.id !== id),
        }));
        return;
      }

      const res = await fetch(`/api/scripts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete script.");
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const generateCaptionPack = useCallback(async (input: GenerateCaptionInput) => {
    const res = await fetch("/api/captions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to generate captions.");
    }
    setState((prev) => ({
      ...prev,
      captionQuota: data.quota ?? prev.captionQuota,
      creditQuota: data.credits ?? prev.creditQuota,
    }));
    return {
      caption: data.caption as GeneratedCaption,
      quota: data.quota as CaptionUsageQuota,
    };
  }, []);

  const saveCaptionRecord = useCallback(
    async (caption: GeneratedCaption) => {
      const isExistingUuid =
        !caption.id.startsWith("draft-caption-") &&
        !caption.id.startsWith("caption-preview-");

      const res = await fetch("/api/captions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: isExistingUuid ? caption.id : undefined,
          topic: caption.topic,
          platform: caption.platform,
          language: caption.language,
          tone: caption.tone,
          audience: caption.audience,
          keywords: caption.keywords,
          captionVariations: caption.captionVariations,
          hashtags: caption.hashtags,
          cta: caption.cta,
          youtubeTitle: caption.youtubeTitle,
          youtubeDescription: caption.youtubeDescription,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save caption pack.");
      }
      await refreshWorkspace();
      return mapCaptionRow(
        data.caption as Record<string, unknown>,
        caption.audience
      );
    },
    [refreshWorkspace]
  );

  const deleteCaptionRecord = useCallback(
    async (id: string) => {
      if (
        id.startsWith("caption-preview-") ||
        id.startsWith("draft-caption-")
      ) {
        setState((prev) => ({
          ...prev,
          captions: prev.captions.filter((c) => c.id !== id),
        }));
        return;
      }

      const res = await fetch(`/api/captions?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete caption pack.");
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const saveCalendarPost = useCallback(
    async (input: SaveCalendarPostInput) => {
      if (input.id && input.id.startsWith("cal-preview-")) {
        setState((prev) => ({
          ...prev,
          calendarPosts: prev.calendarPosts.map((p) =>
            p.id === input.id
              ? {
                  ...p,
                  title: input.title,
                  platform: input.platform,
                  date: input.date,
                  timeSlot: input.timeSlot,
                  contentType: input.contentType,
                  status: input.status,
                  caption: input.caption ?? "",
                  scriptId: input.scriptId ?? undefined,
                  scriptTitle: input.scriptTitle ?? undefined,
                  notes: input.notes,
                }
              : p
          ),
        }));
        return;
      }

      const isEdit = Boolean(input.id);
      const res = await fetch("/api/calendar", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: input.id,
          title: input.title,
          platform: input.platform,
          date: input.date,
          timeSlot: input.timeSlot,
          contentType: input.contentType,
          status: input.status,
          caption: input.caption ?? "",
          scriptId: input.scriptId ?? null,
          scriptTitle: input.scriptTitle ?? "",
          notes: input.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            (isEdit
              ? "Failed to update calendar post."
              : "Failed to add calendar post.")
        );
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const updateCalendarPostStatus = useCallback(
    async (id: string, status: CalendarStatus) => {
      if (id.startsWith("cal-preview-")) {
        setState((prev) => ({
          ...prev,
          calendarPosts: prev.calendarPosts.map((p) =>
            p.id === id ? { ...p, status } : p
          ),
        }));
        return;
      }

      const res = await fetch("/api/calendar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update post status.");
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const removeCalendarPost = useCallback(
    async (id: string) => {
      if (id.startsWith("cal-preview-")) {
        setState((prev) => ({
          ...prev,
          calendarPosts: prev.calendarPosts.filter((p) => p.id !== id),
        }));
        return;
      }

      const res = await fetch(`/api/calendar?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete calendar post.");
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const toggleSavedItem = useCallback(
    async (category: ContentCategory, id: string, isSaved: boolean) => {
      if (id.includes("-preview-")) {
        setState((prev) => ({
          ...prev,
          ideas:
            category === "idea"
              ? prev.ideas.map((item) =>
                  item.id === id ? { ...item, isSaved } : item
                )
              : prev.ideas,
          scripts:
            category === "script"
              ? prev.scripts.map((item) =>
                  item.id === id ? { ...item, isSaved } : item
                )
              : prev.scripts,
          captions:
            category === "caption"
              ? prev.captions.map((item) =>
                  item.id === id ? { ...item, isSaved } : item
                )
              : prev.captions,
        }));
        return;
      }

      const res = await fetch("/api/saved", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, id, isSaved }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update saved item.");
      }
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const loadPreviewSamples = useCallback(() => {
    setState((prev) => ({
      ...prev,
      ideas: PREVIEW_IDEAS.map((i, idx) => ({ ...i, isSaved: idx === 0 })),
      scripts: PREVIEW_SCRIPTS.map((s, idx) => ({ ...s, isSaved: idx === 0 })),
      captions: PREVIEW_CAPTIONS.map((c, idx) => ({ ...c, isSaved: idx === 0 })),
      calendarPosts: PREVIEW_CALENDAR_POSTS,
      isPreviewMode: true,
    }));
  }, []);

  const clearWorkspaceToEmpty = useCallback(() => {
    if (state.isPreviewMode) {
      void refreshWorkspace();
    } else {
      setState((prev) => ({
        ...prev,
        ideas: [],
        scripts: [],
        captions: [],
        calendarPosts: [],
        isPreviewMode: false,
      }));
    }
  }, [state.isPreviewMode, refreshWorkspace]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setState({
      profile: DEFAULT_CREATOR_PROFILE,
      subscriptionTier: "free",
      creditQuota: null,
      ideaQuota: null,
      scriptQuota: null,
      captionQuota: null,
      ideas: [],
      scripts: [],
      captions: [],
      calendarPosts: [],
      isPreviewMode: false,
      isHydrated: true,
      isAuthenticated: false,
      workspaceError: null,
    });
  }, []);

  const savedItems = useMemo<SavedContentItem[]>(() => {
    const fromIdeas: SavedContentItem[] = state.ideas
      .filter((i) => i.isSaved)
      .map((i) => ({
        id: `idea-${i.id}`,
        sourceId: i.id,
        title: i.title,
        category: "idea",
        platform: i.platform,
        language: i.language as CreatorLanguage,
        status: "Draft",
        previewText: i.description || i.hook,
        fullText: `Title: ${i.title}\nDescription: ${i.description}\nTarget Audience: ${i.targetAudience}\nHook: ${i.hook}\nPlatform: ${i.platform}\nFormat: ${i.format}`,
        tags: [i.niche, i.platform, i.language],
        isPreviewSample: i.isPreviewSample,
        savedAt: i.createdAt,
      }));

    const fromScripts: SavedContentItem[] = state.scripts
      .filter((s) => s.isSaved)
      .map((s) => ({
        id: `script-${s.id}`,
        sourceId: s.id,
        title: s.title,
        category: "script",
        platform: s.platform,
        language: s.language as CreatorLanguage,
        status: s.status,
        previewText: s.hook,
        fullText: [
          `1. HOOK:\n${s.hook}`,
          s.introduction ? `2. INTRODUCTION:\n${s.introduction}` : "",
          `3. MAIN SCRIPT:\n${s.body.join("\n")}`,
          s.exampleOrStory
            ? `4. EXAMPLE / STORY:\n${s.exampleOrStory}`
            : "",
          s.conclusion ? `5. CONCLUSION:\n${s.conclusion}` : "",
          `6. CALL TO ACTION:\n${s.cta}`,
        ]
          .filter(Boolean)
          .join("\n\n"),
        tags: [s.format, s.tone, s.language],
        isPreviewSample: s.isPreviewSample,
        savedAt: s.createdAt,
      }));

    const fromCaptions: SavedContentItem[] = state.captions
      .filter((c) => c.isSaved)
      .map((c) => ({
        id: `caption-${c.id}`,
        sourceId: c.id,
        title: `${c.topic} Caption`,
        category: "caption",
        platform: c.platform,
        language: c.language as CreatorLanguage,
        status: "Ready",
        previewText: c.captionVariations[0] || c.captionText.slice(0, 140),
        fullText: [
          ...c.captionVariations.map((v, i) => `Caption ${i + 1}:\n${v}`),
          c.cta ? `CTA:\n${c.cta}` : "",
          c.hashtags.length ? `Hashtags:\n${c.hashtags.join(" ")}` : "",
          c.youtubeTitle ? `YouTube Title:\n${c.youtubeTitle}` : "",
          c.youtubeDescription
            ? `YouTube Description:\n${c.youtubeDescription}`
            : "",
        ]
          .filter(Boolean)
          .join("\n\n"),
        tags: [c.tone, c.platform, c.language],
        isPreviewSample: c.isPreviewSample,
        savedAt: c.createdAt,
      }));

    return [...fromScripts, ...fromIdeas, ...fromCaptions];
  }, [state.ideas, state.scripts, state.captions]);

  return (
    <WorkspaceContext.Provider
      value={{
        ...state,
        savedItems,
        refreshWorkspace,
        savePreferences,
        generateIdeaBatch,
        saveIdeaRecord,
        deleteIdeaRecord,
        generateScriptDraft,
        transformScriptDraft,
        saveScriptRecord,
        deleteScriptRecord,
        generateCaptionPack,
        saveCaptionRecord,
        deleteCaptionRecord,
        saveCalendarPost,
        updateCalendarPostStatus,
        removeCalendarPost,
        toggleSavedItem,
        loadPreviewSamples,
        clearWorkspaceToEmpty,
        logout,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside a WorkspaceProvider");
  }
  return ctx;
}
