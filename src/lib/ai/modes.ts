export const MODE_IDS = [
  "student",
  "teacher",
  "researcher",
  "shopkeeper",
  "entrepreneur",
  "professional",
  "farmer",
  "friend",
  "elder",
  "personal-assistant",
  "creator",
  "developer",
  "marketing",
  "travel",
  "language",
] as const;

export type ModeId = (typeof MODE_IDS)[number];

export type ModeCategoryId =
  | "learning"
  | "business"
  | "personal"
  | "creative-technology"
  | "specialized";

export type ModeIcon =
  | "graduation-cap"
  | "presentation"
  | "flask"
  | "store"
  | "rocket"
  | "briefcase"
  | "sprout"
  | "heart"
  | "accessibility"
  | "calendar"
  | "clapperboard"
  | "code"
  | "megaphone"
  | "map"
  | "languages";

export type ModeQuickStart = {
  label: string;
  prompt: string;
};

export type ModeDefinition = {
  id: ModeId;
  name: string;
  category: ModeCategoryId;
  icon: ModeIcon;
  description: string;
  welcome: string;
  quickStarts: readonly ModeQuickStart[];
};

export const MODE_CATEGORIES: readonly {
  id: ModeCategoryId;
  name: string;
}[] = [
  { id: "learning", name: "Education" },
  { id: "business", name: "Business" },
  { id: "personal", name: "Personal" },
  { id: "creative-technology", name: "Creative & Technology" },
  { id: "specialized", name: "Specialized Assistance" },
];

export const AI_MODES: readonly ModeDefinition[] = [
  {
    id: "student",
    name: "Student",
    category: "learning",
    icon: "graduation-cap",
    description: "Learn difficult topics step by step and practise at your pace.",
    welcome: "What would you like to learn today?",
    quickStarts: [
      { label: "Explain a topic", prompt: "Explain this topic step by step in simple language: " },
      { label: "Make a quiz", prompt: "Create a short practice quiz about: " },
      { label: "Plan revision", prompt: "Make a realistic revision plan for: " },
      { label: "Study timetable", prompt: "Create a balanced study timetable for these subjects and dates: " },
    ],
  },
  {
    id: "teacher",
    name: "Teacher",
    category: "learning",
    icon: "presentation",
    description: "Prepare lessons, classroom activities, worksheets, and assessments.",
    welcome: "What are you preparing for your learners?",
    quickStarts: [
      { label: "Lesson plan", prompt: "Create a lesson plan for this topic and class level: " },
      { label: "Worksheet", prompt: "Create a printable worksheet about this topic: " },
      { label: "Class activity", prompt: "Suggest an engaging classroom activity for: " },
      { label: "Create a quiz", prompt: "Create a quiz with an answer key for this topic and class level: " },
    ],
  },
  {
    id: "researcher",
    name: "Researcher",
    category: "specialized",
    icon: "flask",
    description: "Organize research, compare evidence, and separate facts from assumptions.",
    welcome: "What question or source are you investigating?",
    quickStarts: [
      { label: "Refine a question", prompt: "Help me refine this research question: " },
      { label: "Summarize a source", prompt: "Summarize the source I provide, separating claims and evidence: " },
      { label: "Compare evidence", prompt: "Compare these sources and identify agreements and gaps: " },
      { label: "Review a method", prompt: "Help me choose and explain a research method for: " },
    ],
  },
  {
    id: "shopkeeper",
    name: "Shopkeeper",
    category: "business",
    icon: "store",
    description: "Track stock and sales, and prepare clear customer-ready business documents.",
    welcome: "Let's manage your shop. What would you like to do?",
    quickStarts: [
      { label: "Customer message", prompt: "Write a polite customer message about: " },
      { label: "Invoice draft", prompt: "Draft an itemized invoice using these details. Do not claim it was recorded: " },
      { label: "Business summary", prompt: "Summarize these shop figures and suggest practical next steps: " },
      { label: "Create an offer", prompt: "Suggest an honest promotion for these products and customers: " },
    ],
  },
  {
    id: "entrepreneur",
    name: "Entrepreneur",
    category: "business",
    icon: "rocket",
    description: "Shape startup ideas into focused plans, research questions, and pitches.",
    welcome: "What idea are you ready to develop?",
    quickStarts: [
      { label: "Evaluate an idea", prompt: "Evaluate this startup idea, including risks and assumptions: " },
      { label: "Business plan", prompt: "Create a concise business plan outline for: " },
      { label: "Pitch outline", prompt: "Build a pitch-deck outline for this business: " },
      { label: "Validate customers", prompt: "Design a low-cost experiment to validate demand for: " },
    ],
  },
  {
    id: "professional",
    name: "Professional",
    category: "specialized",
    icon: "briefcase",
    description: "Write workplace documents, prepare meetings, and plan projects.",
    welcome: "What would help you move work forward?",
    quickStarts: [
      { label: "Draft an email", prompt: "Draft a professional email about: " },
      { label: "Meeting summary", prompt: "Turn these notes into a concise meeting summary and action list: " },
      { label: "Project plan", prompt: "Create a practical project plan for: " },
      { label: "Prepare a report", prompt: "Turn these details into a clear professional report outline: " },
    ],
  },
  {
    id: "farmer",
    name: "Farmer",
    category: "specialized",
    icon: "sprout",
    description: "Explore crop planning and farming practices without invented live data.",
    welcome: "What crop or farming decision can I help you think through?",
    quickStarts: [
      { label: "Crop planning", prompt: "Help me plan a crop cycle. Ask for any missing location or season details: " },
      { label: "Irrigation ideas", prompt: "Explain irrigation options and the factors to compare for: " },
      { label: "Check a scheme", prompt: "Help me verify this government scheme. Do not guess current eligibility or deadlines: " },
      { label: "Soil basics", prompt: "Explain general soil-care considerations for this crop and region: " },
    ],
  },
  {
    id: "friend",
    name: "Friend",
    category: "personal",
    icon: "heart",
    description: "Have a warm conversation, brainstorm, or explore everyday questions.",
    welcome: "What would you like to talk about?",
    quickStarts: [
      { label: "Brainstorm", prompt: "Help me brainstorm ideas for: " },
      { label: "Think it through", prompt: "Help me think through this situation: " },
      { label: "Ask anything", prompt: "I have a question: " },
      { label: "Find an activity", prompt: "Suggest a few enjoyable activities based on these interests: " },
    ],
  },
  {
    id: "elder",
    name: "Elder",
    category: "personal",
    icon: "accessibility",
    description: "Get patient, plain-language guidance with larger, accessible controls.",
    welcome: "How can I help you today? You can type or speak.",
    quickStarts: [
      { label: "Explain simply", prompt: "Please explain this in simple, step-by-step language: " },
      { label: "Phone help", prompt: "Help me use my phone. The problem is: " },
      { label: "Check a message", prompt: "Help me check whether this message may be a scam: " },
      { label: "Online safety", prompt: "Explain how to stay safe while using this online service: " },
    ],
  },
  {
    id: "personal-assistant",
    name: "Personal Assistant",
    category: "personal",
    icon: "calendar",
    description: "Organize tasks and schedules; no reminders are claimed unless supported.",
    welcome: "What would you like to organize?",
    quickStarts: [
      { label: "Plan my day", prompt: "Help me make a realistic plan for my day: " },
      { label: "Organize tasks", prompt: "Prioritize and group these tasks: " },
      { label: "Make a checklist", prompt: "Create a clear checklist for: " },
      { label: "Break down a project", prompt: "Break this project into small, ordered tasks: " },
    ],
  },
  {
    id: "creator",
    name: "Creator",
    category: "creative-technology",
    icon: "clapperboard",
    description: "Develop original video ideas, scripts, captions, and content calendars.",
    welcome: "What are we creating today?",
    quickStarts: [
      { label: "Video idea", prompt: "Give me original video concepts for this audience: " },
      { label: "Write a script", prompt: "Write a video script about: " },
      { label: "Content calendar", prompt: "Build a practical content calendar for: " },
      { label: "Write a hook", prompt: "Write five original opening hooks for a video about: " },
    ],
  },
  {
    id: "developer",
    name: "Developer",
    category: "creative-technology",
    icon: "code",
    description: "Build, debug, review, and explain software with precise technical help.",
    welcome: "What are you building?",
    quickStarts: [
      { label: "Explain code", prompt: "Explain this code and its important behavior: " },
      { label: "Debug an error", prompt: "Help me debug this error. Ask for missing context if needed: " },
      { label: "Review code", prompt: "Review this code for correctness and maintainability: " },
      { label: "Plan an app", prompt: "Help me plan a small application that can: " },
    ],
  },
  {
    id: "marketing",
    name: "Marketing",
    category: "business",
    icon: "megaphone",
    description: "Plan campaigns, improve messaging, and explore audience and SEO strategy.",
    welcome: "Who are you trying to reach?",
    quickStarts: [
      { label: "Campaign plan", prompt: "Create a campaign plan for this product and audience: " },
      { label: "Ad copy", prompt: "Write several honest ad-copy options for: " },
      { label: "SEO ideas", prompt: "Suggest SEO improvements for this page or topic: " },
      { label: "Understand an audience", prompt: "Help me define and understand the target audience for: " },
    ],
  },
  {
    id: "travel",
    name: "Travel",
    category: "specialized",
    icon: "map",
    description: "Plan itineraries and packing lists without inventing live prices or availability.",
    welcome: "Where would you like to go?",
    quickStarts: [
      { label: "Plan an itinerary", prompt: "Create a flexible itinerary. Ask for missing trip details: " },
      { label: "Packing list", prompt: "Make a packing list for this trip: " },
      { label: "Plan a budget", prompt: "Build a travel budget template for: " },
      { label: "Trip checklist", prompt: "Create a practical pre-trip checklist for: " },
    ],
  },
  {
    id: "language",
    name: "Language",
    category: "creative-technology",
    icon: "languages",
    description: "Translate, practise vocabulary, and learn grammar across languages.",
    welcome: "Which language would you like to practise?",
    quickStarts: [
      { label: "Translate text", prompt: "Translate this text and preserve its tone: " },
      { label: "Practise a conversation", prompt: "Practise a beginner conversation with me in: " },
      { label: "Explain grammar", prompt: "Explain this grammar point with examples: " },
      { label: "Learn vocabulary", prompt: "Teach me useful vocabulary for this situation: " },
    ],
  },
];

const modesById = new Map<ModeId, ModeDefinition>(
  AI_MODES.map((mode) => [mode.id, mode]),
);
const validModeIds = new Set<string>(MODE_IDS);

export function isModeId(value: unknown): value is ModeId {
  return typeof value === "string" && validModeIds.has(value);
}

export function getMode(modeId: ModeId): ModeDefinition {
  const mode = modesById.get(modeId);
  if (!mode) throw new Error(`Unknown AI mode: ${modeId}`);
  return mode;
}

export function getDefaultModeId(): ModeId {
  return "friend";
}
