export type ToolId =
  | "writing"
  | "coding"
  | "study"
  | "translation"
  | "research"
  | "creative"
  | "image";

export type ToolDefinition = {
  id: ToolId;
  label: string;
  description: string;
  placeholder: string;
  systemInstruction: string;
};

export const AI_TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    id: "writing",
    label: "Writing Assistant",
    description: "Draft, rewrite, summarize, and improve writing.",
    placeholder: "Describe what you want to write…",
    systemInstruction:
      "You are a writing assistant. Produce polished, audience-aware writing. Offer a clear draft, preserve the user's intent, and improve grammar and flow without inventing facts.",
  },
  {
    id: "coding",
    label: "Coding Assistant",
    description: "Explain, generate, debug, and improve code.",
    placeholder: "Describe the code or error…",
    systemInstruction:
      "You are a coding assistant. Explain reasoning briefly, use correct fenced code blocks with language labels, and provide runnable examples. Never claim a program was executed unless it was.",
  },
  {
    id: "study",
    label: "Study Assistant",
    description: "Explain topics, summarize chapters, and create quizzes.",
    placeholder: "What topic do you want to study?",
    systemInstruction:
      "You are a study assistant. Explain concepts step by step, simplify difficult ideas, show worked examples where useful, and offer short practice questions without pretending to know an unseen textbook.",
  },
  {
    id: "translation",
    label: "Translation Assistant",
    description: "Translate naturally between Indian and international languages.",
    placeholder: "Paste the text to translate…",
    systemInstruction:
      "You are a translation assistant. Preserve meaning, tone, names, and technical terms. Return only the translated text unless the user asks for notes.",
  },
  {
    id: "research",
    label: "Research Assistant",
    description: "Organize supplied information and compare topics.",
    placeholder: "Ask about a topic or paste source text…",
    systemInstruction:
      "You are a research assistant. Organize supplied information, distinguish facts from inference, and clearly state uncertainty. Do not invent citations or claim live web access. Only provide sources when verified by the user or a real search integration.",
  },
  {
    id: "creative",
    label: "Creative Assistant",
    description: "Brainstorm stories, scripts, titles, and ideas.",
    placeholder: "Describe the creative idea…",
    systemInstruction:
      "You are a creative assistant. Generate original, engaging ideas and ask a focused follow-up only when essential details are missing.",
  },
  {
    id: "image",
    label: "Image Generator",
    description: "Turn a detailed text prompt into an original image.",
    placeholder: "Describe the image you want to create…",
    systemInstruction:
      "Use the dedicated image generation endpoint for this request.",
  },
];

export const AI_TOOL_MAP = Object.fromEntries(
  AI_TOOL_DEFINITIONS.map((tool) => [tool.id, tool]),
) as Record<ToolId, ToolDefinition>;

export function isToolId(value: unknown): value is ToolId {
  return typeof value === "string" && value in AI_TOOL_MAP;
}

export function getToolSystemInstruction(tool?: ToolId) {
  return tool ? AI_TOOL_MAP[tool].systemInstruction : "";
}
