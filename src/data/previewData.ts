import {
  CalendarPost,
  ContentIdea,
  CreatorProfile,
  GeneratedCaption,
  GeneratedScript,
  SavedContentItem,
} from "@/types/creator";

/**
 * Clearly labelled UI preview data for Indian content creators.
 * These sample records only demonstrate layout and workflow states —
 * they are never real social media analytics.
 */

export const DEFAULT_CREATOR_PROFILE: CreatorProfile = {
  name: "Aarav Sharma",
  handle: "@aaravcreates.in",
  email: "aarav@creatoros.in",
  niche: "Tech & Personal Finance",
  city: "Bengaluru, India",
  primaryLanguage: "Hinglish",
  platforms: ["Instagram", "YouTube", "Facebook"],
  audience: "Indian college students & young working professionals (18-30)",
  contentStyle: "Crisp, practical & relatable storytelling",
  postingFrequency: "5 posts / week",
  postingGoalPerWeek: 5,
  onboardingCompleted: false,
};

export const PREVIEW_IDEAS: ContentIdea[] = [
  {
    id: "idea-preview-1",
    title: "₹500/day SIP vs New iPhone EMI — Real Math for 22-Year-Olds",
    description:
      "Compare a 3-year flagship phone EMI against a ₹500/day mutual fund SIP using clear ₹ visuals relatable to young salaried Indians.",
    targetAudience: "Indian college students & first-job earners (20-27)",
    hook: "Agar aap har mahine ₹4,500 ki EMI bhar rahe ho, toh yeh 30-second math dekh lo...",
    platform: "Instagram",
    format: "Reel (45 sec)",
    niche: "Personal Finance",
    language: "English",
    contentType: "Short-form Video (Reel / Short)",
    angle: "Relatable comparison with UPI/EMI habits in Tier-1 & Tier-2 India",
    isPreviewSample: true,
    createdAt: "2026-12-16",
  },
  {
    id: "idea-preview-2",
    title: "3 AI Tools Every Indian Freelancer Needs Before 2027",
    description:
      "Quick screen-recorded walkthrough showing 3 practical AI workflows that save freelance editors, writers, and designers 3+ hours daily.",
    targetAudience: "Indian freelancers, designers & solo agency owners",
    hook: "Stop spending 4 hours editing client deliverables — these 3 workflows cut it to 25 minutes.",
    platform: "YouTube",
    format: "YouTube Short (55 sec)",
    niche: "Tech & Productivity",
    language: "English",
    contentType: "Short-form Video (Reel / Short)",
    angle: "Fast-paced screen-recording walkthrough with Hindi/English captions",
    isPreviewSample: true,
    createdAt: "2026-12-15",
  },
  {
    id: "idea-preview-3",
    title: "Budget Home Studio Setup Under ₹12,000 (Flipkart + Amazon)",
    description:
      "Break down an affordable bedroom creator setup with collar mic, softbox light, and tripod links under ₹12,000.",
    targetAudience: "Beginner Indian YouTubers and Instagram creators",
    hook: "Mehenga camera chahiye? Bilkul nahi. Yeh ₹12,000 ka setup crisp 4K look deta hai.",
    platform: "Facebook",
    format: "Facebook Reel (60 sec)",
    niche: "Creator Gear",
    language: "Hindi",
    contentType: "Short-form Video (Reel / Short)",
    angle: "Affordable ring light, collar mic, and natural window lighting hacks",
    isPreviewSample: true,
    createdAt: "2026-12-14",
  },
  {
    id: "idea-preview-4",
    title: "How Regional Creators Are Growing Faster Than Metro Channels",
    description:
      "Data-backed storytelling carousel showing why Hindi, Marathi, and regional language channels are seeing higher watch-time and brand deals.",
    targetAudience: "Indian brand managers, marketers & regional creators",
    hook: "Hindi, Tamil aur Marathi creators ke views metro English channels se 2x kyun aa rahe hain?",
    platform: "LinkedIn",
    format: "Carousel Post",
    niche: "Creator Economy",
    language: "Marathi",
    contentType: "Carousel / Educational Slides",
    angle: "Thought-leadership breakdown for brand managers and creators",
    isPreviewSample: true,
    createdAt: "2026-12-13",
  },
];

export const PREVIEW_SCRIPTS: GeneratedScript[] = [
  {
    id: "script-preview-1",
    title: "UPI AutoPay Traps You Should Check Today",
    topic: "UPI AutoPay hidden subscriptions",
    platform: "Instagram",
    format: "Instagram Reel",
    videoDuration: "45 seconds",
    tone: "Crisp & Relatable",
    language: "Hindi",
    niche: "Personal Finance",
    targetAudience: "Young Indian UPI users (18-32)",
    hook: "आपके बैंक अकाउंट से हर महीने ₹1,200 चुपचाप कट रहा है और आपको पता भी नहीं है!",
    introduction:
      "हम सब फ्री ट्रायल लेने के लिए UPI AutoPay ऑन कर देते हैं, लेकिन ट्रायल खत्म होने के बाद हर महीने पैसे कटते रहते हैं।",
    body: [
      "[0:08 - 0:20] अपने फोन की स्क्रीन दिखाएं और UPI ऐप में 'AutoPay / Mandates' सेक्शन खोलें।",
      "[0:20 - 0:34] समझाएं कि OTT ऐप्स, जिम मेंबरशिप और पुराने टूल्स कैसे बैकग्राउंड में रिन्यू होते रहते हैं।",
    ],
    exampleOrStory:
      "पिछले हफ्ते मेरे एक दोस्त ने चेक किया और उसके 3 भूले हुए सब्सक्रिप्शन से साल के ₹14,000 बच गए।",
    conclusion:
      "महीने में सिर्फ एक बार 30 सेकंड निकालकर अपने एक्टिव मैंडेट जरूर रिव्यू करें।",
    cta: "कमेंट में 'UPI' लिखें और मैं आपको अपनी फ्री मंथली मनी-ऑडिट चेकलिस्ट भेज दूंगा!",
    estimatedDuration: "45 seconds",
    status: "Ready",
    isPreviewSample: true,
    createdAt: "2026-12-16",
  },
  {
    id: "script-preview-2",
    title: "My 1-Hour Sunday Batch Filming System for Creators",
    topic: "Sunday batch filming workflow",
    platform: "YouTube",
    format: "YouTube long video",
    videoDuration: "8 minutes",
    tone: "Educational & Clear",
    language: "English",
    niche: "Creator Productivity",
    targetAudience: "Indian part-time creators & solo educators",
    hook: "Posting 5 times a week feels impossible only when you film one video at a time.",
    introduction:
      "If you juggle college or a 9-to-6 job in India, daily filming leads straight to burnout. Here is the exact 60-minute Sunday routine I use to film a whole week of content.",
    body: [
      "[0:45 - 2:30] Block 1: Group 4 hooks and outline 6-part scripts inside CreatorOS AI in 20 minutes.",
      "[2:30 - 5:00] Block 2: Keep one desk lighting setup fixed and use the two-shirt switch trick for A-roll.",
      "[5:00 - 6:45] Block 3: Record quick B-roll cutaways on your phone in 10 minutes flat.",
    ],
    exampleOrStory:
      "A Bengaluru tech creator I mentored went from posting once every 2 weeks to 5 consistent Reels/week using only Sunday mornings from 9 to 10 AM.",
    conclusion:
      "Consistency is a scheduling and batching system, not a willpower test.",
    cta: "Subscribe and drop 'BATCH' in the comments if you want my Sunday filming checklist.",
    estimatedDuration: "8 minutes",
    status: "Draft",
    isPreviewSample: true,
    createdAt: "2026-12-14",
  },
];

export const PREVIEW_CAPTIONS: GeneratedCaption[] = [
  {
    id: "caption-preview-1",
    topic: "Budget Creator Desk Tour",
    platform: "Instagram",
    tone: "Warm & Conversational",
    language: "Hindi",
    audience: "Beginner Indian creators building a home setup",
    keywords: "budget desk setup, creator gear, home studio India",
    captionText:
      "छोटा डेस्क, बड़े सपने। ✨\n\nजब शुरुआत की थी तब सिर्फ एक फोन और खिड़की की रोशनी थी। आज भी सेटअप सिंपल है, बस हर हफ्ते कंसिस्टेंसी बेहतर हुई है।",
    captionVariations: [
      "छोटा डेस्क, बड़े सपने। ✨\n\nजब शुरुआत की थी तब सिर्फ एक फोन और खिड़की की रोशनी थी। आज भी सेटअप सिंपल है, बस हर हफ्ते कंसिस्टेंसी बेहतर हुई है।",
      "महंगे स्टूडियो का इंतज़ार मत कीजिए — एक साफ़ कोना, नेचुरल लाइट और सही माइक शुरुआत के लिए काफी है।",
      "मेरा सिंपल होम डेस्क टूर: ₹10,000 से कम में साफ़ ऑडियो और लाइटिंग के साथ क्रिएटिव काम कैसे होता है।",
    ],
    hashtags: [
      "#IndianCreator",
      "#DeskSetupIndia",
      "#ContentCreatorIndia",
      "#HomeStudioSetup",
      "#CreatorRoutine",
    ],
    cta: "आपका सबसे पसंदीदा बजट डेस्क गियर कौन-सा है? नीचे कमेंट में बताएं 👇",
    youtubeTitle: "My Budget Home Desk Setup Under ₹10,000 for Indian Creators",
    youtubeDescription:
      "A practical walkthrough of my minimal home desk setup for filming Reels and YouTube videos on a budget, including lighting, mic placement, and cable management tips.",
    isPreviewSample: true,
    createdAt: "2026-12-15",
  },
  {
    id: "caption-preview-2",
    topic: "Why Consistency Beats Viral Luck",
    platform: "LinkedIn",
    tone: "Insightful",
    language: "English",
    audience: "Indian solo creators & digital educators",
    keywords: "content consistency, creator workflow, weekly publishing",
    captionText:
      "One spike in views is unpredictable. A repeatable weekly workflow is what builds audience trust over time.\n\nBreaking scripting, filming, and captions into small weekly blocks makes publishing sustainable.",
    captionVariations: [
      "One spike in views is unpredictable. A repeatable weekly workflow is what builds audience trust over time.",
      "Most creators don't lack ideas — they lack a calm weekly system to turn ideas into finished posts.",
      "Over the last 90 days, batching scripts and captions on Sundays reduced my daily friction more than any new gear.",
    ],
    hashtags: [
      "#CreatorEconomyIndia",
      "#ContentWorkflow",
      "#PersonalBranding",
      "#DigitalCreators",
      "#CreatorTips",
    ],
    cta: "What slows down your weekly publishing most right now: ideas, scripting, or editing?",
    youtubeTitle: "How a Weekly Content System Helps Solo Creators Stay Consistent",
    youtubeDescription:
      "In this video, we break down a practical weekly workflow for Indian creators covering idea capture, batch scripting, and caption planning without relying on guesswork.",
    isPreviewSample: true,
    createdAt: "2026-12-12",
  },
];

export const PREVIEW_CALENDAR_POSTS: CalendarPost[] = [
  {
    id: "cal-preview-1",
    title: "UPI AutoPay Traps Reel",
    platform: "Instagram",
    date: "2026-12-18",
    timeSlot: "07:30 PM IST",
    contentType: "Reel",
    status: "Ready",
    caption:
      "हर महीने चुपचाप कटने वाले UPI AutoPay subscriptions आज ही चेक करें! 👇 #PersonalFinanceIndia #UPITips",
    scriptId: "script-preview-1",
    scriptTitle: "UPI AutoPay Traps You Should Check Today",
    notes: "UI Preview sample — hook tested in Hindi",
    isPreviewSample: true,
  },
  {
    id: "cal-preview-2",
    title: "3 AI Tools for Freelancers",
    platform: "YouTube",
    date: "2026-12-19",
    timeSlot: "06:00 PM IST",
    contentType: "YouTube Short",
    status: "Draft",
    caption:
      "3 AI workflows that save Indian freelancers hours every week. Which tool do you use daily?",
    scriptTitle: "3 AI Tools Every Indian Freelancer Needs",
    notes: "UI Preview sample — cross-post thumbnail ready",
    isPreviewSample: true,
  },
  {
    id: "cal-preview-3",
    title: "Budget Studio Setup ₹12k",
    platform: "Facebook",
    date: "2026-12-20",
    timeSlot: "01:00 PM IST",
    contentType: "Reel",
    status: "Idea",
    caption:
      "₹12,000 के अंदर साफ 4K-look होम स्टूडियो सेटअप कैसे बनाएं।",
    notes: "UI Preview sample — add product links in comment",
    isPreviewSample: true,
  },
  {
    id: "cal-preview-4",
    title: "Sunday Batch Filming Guide",
    platform: "YouTube",
    date: "2026-12-21",
    timeSlot: "11:00 AM IST",
    contentType: "Long Video",
    status: "Ready",
    caption:
      "Film 5 videos in 1 hour on Sunday without daily burnout. Full workflow breakdown inside!",
    scriptId: "script-preview-2",
    scriptTitle: "My 1-Hour Sunday Batch Filming System for Creators",
    notes: "UI Preview sample — weekend deep-dive slot",
    isPreviewSample: true,
  },
  {
    id: "cal-preview-5",
    title: "Regional Creator Growth Carousel",
    platform: "LinkedIn",
    date: "2026-12-22",
    timeSlot: "09:30 AM IST",
    contentType: "Carousel",
    status: "Published",
    caption:
      "Why Hindi and Marathi creators are seeing stronger community retention across Tier-2 India.",
    notes: "UI Preview sample — 6-slide breakdown",
    isPreviewSample: true,
  },
];

export const PREVIEW_SAVED_ITEMS: SavedContentItem[] = [
  {
    id: "saved-preview-1",
    sourceId: "script-preview-1",
    title: "UPI AutoPay Traps You Should Check Today",
    category: "script",
    platform: "Instagram",
    language: "Hinglish",
    status: "Ready",
    previewText:
      "Hook: Aapke bank account se har mahine ₹1,200 chup-chaap kat raha hai aur aapko pata bhi nahi hai!",
    fullText:
      "HOOK:\nAapke bank account se har mahine ₹1,200 chup-chaap kat raha hai aur aapko pata bhi nahi hai!\n\nBODY:\n[0:03 - 0:15] Show phone screen opening any UPI app > AutoPay Mandates section.\n[0:15 - 0:30] Explain how free trial OTT apps quietly auto-renew.\n[0:30 - 0:45] Walk through 2-tap Pause/Revoke Mandate flow.\n\nCTA:\nComment 'UPI' and I'll DM you my free monthly money-audit checklist!",
    tags: ["Finance", "UPI", "Hinglish", "Reel"],
    isPreviewSample: true,
    savedAt: "2026-12-16",
  },
  {
    id: "saved-preview-2",
    sourceId: "idea-preview-1",
    title: "₹500/day SIP vs New iPhone EMI",
    category: "idea",
    platform: "Instagram",
    language: "Hinglish",
    status: "Draft",
    previewText:
      "Relatable comparison with UPI/EMI habits in Tier-1 & Tier-2 India.",
    fullText:
      "Title: ₹500/day SIP vs New iPhone EMI — Real Math for 22-Year-Olds\nHook: Agar aap har mahine ₹4,500 ki EMI bhar rahe ho, toh yeh 30-second math dekh lo...\nAngle: Visual split screen comparing 3-year phone depreciation vs mutual fund compounding.",
    tags: ["SIP", "GenZ India", "Hook"],
    isPreviewSample: true,
    savedAt: "2026-12-16",
  },
  {
    id: "saved-preview-3",
    sourceId: "caption-preview-1",
    title: "Budget Creator Desk Tour Caption",
    category: "caption",
    platform: "Instagram",
    language: "Hinglish",
    status: "Scheduled",
    previewText:
      "Chhota desk, bade sapne. Jab shuru kiya tha tab sirf ek phone aur window light thi...",
    fullText:
      "Chhota desk, bade sapne. ✨\n\nJab shuru kiya tha tab sirf ek phone aur window light thi. Aaj bhi gear simple hai, bas consistency upgrade hui hai.\n\nAapka favourite budget desk accessory kaunsa hai? Neeche batao 👇\n\n#IndianCreator #DeskSetupIndia #ContentCreatorIndia #CreatorLife #ReelsIndia",
    tags: ["DeskSetup", "Caption", "ReelsIndia"],
    isPreviewSample: true,
    savedAt: "2026-12-15",
  },
];
