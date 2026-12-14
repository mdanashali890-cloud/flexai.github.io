export const MODEL_RECOMMENDATIONS_START = "<FLEX_RECOMMENDATIONS>";
export const MODEL_RECOMMENDATIONS_END = "</FLEX_RECOMMENDATIONS>";
export const STREAM_RECOMMENDATIONS_START = "\n\n[FLEX_AI_RECOMMENDATIONS]";
export const STREAM_RECOMMENDATIONS_END = "[/FLEX_AI_RECOMMENDATIONS]";

export const RECOMMENDATION_ICONS = [
  "sparkles",
  "book-open",
  "clipboard",
  "search",
  "lightbulb",
  "chart",
  "file",
  "code",
  "users",
  "calendar",
  "map",
  "languages",
  "store",
  "megaphone",
] as const;

export type RecommendationIcon = (typeof RECOMMENDATION_ICONS)[number];

export type NextStepRecommendation = {
  title: string;
  description: string;
  why: string;
  actionPrompt: string;
  icon: RecommendationIcon;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBoundedText(value: unknown, maxLength: number): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maxLength
  );
}

export function readRecommendations(value: unknown): NextStepRecommendation[] {
  if (!Array.isArray(value) || value.length < 3 || value.length > 5) return [];

  const parsed: NextStepRecommendation[] = [];
  for (const candidate of value) {
    if (
      !isRecord(candidate) ||
      !isBoundedText(candidate.title, 64) ||
      !isBoundedText(candidate.description, 180) ||
      !isBoundedText(candidate.why, 180) ||
      !isBoundedText(candidate.actionPrompt, 800) ||
      typeof candidate.icon !== "string" ||
      !RECOMMENDATION_ICONS.includes(candidate.icon as RecommendationIcon)
    ) {
      return [];
    }

    parsed.push({
      title: candidate.title.trim(),
      description: candidate.description.trim(),
      why: candidate.why.trim(),
      actionPrompt: candidate.actionPrompt.trim(),
      icon: candidate.icon as RecommendationIcon,
    });
  }

  const prompts = new Set(parsed.map((item) => item.actionPrompt.toLowerCase()));
  return prompts.size === parsed.length ? parsed : [];
}

export function parseModelRecommendations(output: string) {
  const start = output.lastIndexOf(MODEL_RECOMMENDATIONS_START);
  if (start < 0) {
    let partialLength = 0;
    for (let length = 1; length < MODEL_RECOMMENDATIONS_START.length; length += 1) {
      if (output.endsWith(MODEL_RECOMMENDATIONS_START.slice(0, length))) {
        partialLength = length;
      }
    }

    return {
      content: partialLength ? output.slice(0, -partialLength).trimEnd() : output,
      recommendations: [],
      hasTrailer: partialLength > 0,
      malformed: partialLength > 0,
    };
  }

  const end = output.indexOf(MODEL_RECOMMENDATIONS_END, start + MODEL_RECOMMENDATIONS_START.length);
  const trailerContent = end < 0
    ? ""
    : output.slice(end + MODEL_RECOMMENDATIONS_END.length);
  const json = end < 0
    ? ""
    : output.slice(start + MODEL_RECOMMENDATIONS_START.length, end).trim();

  if (end < 0 || trailerContent.trim()) {
    return {
      content: output.slice(0, start).trimEnd(),
      recommendations: [],
      hasTrailer: true,
      malformed: true,
    };
  }

  try {
    const parsed: unknown = JSON.parse(json);
    const intentionallyEmpty =
      isRecord(parsed) &&
      Array.isArray(parsed.recommendations) &&
      parsed.recommendations.length === 0;
    const recommendations = isRecord(parsed)
      ? readRecommendations(parsed.recommendations)
      : [];
    return {
      content: output.slice(0, start).trimEnd(),
      recommendations,
      hasTrailer: true,
      malformed: !intentionallyEmpty && recommendations.length === 0,
    };
  } catch {
    return {
      content: output.slice(0, start).trimEnd(),
      recommendations: [],
      hasTrailer: true,
      malformed: true,
    };
  }
}

export function encodeRecommendationFrame(recommendations: NextStepRecommendation[]) {
  return `${STREAM_RECOMMENDATIONS_START}${JSON.stringify(recommendations)}${STREAM_RECOMMENDATIONS_END}`;
}

export function visibleRecommendationStreamContent(streamed: string) {
  const start = streamed.indexOf(STREAM_RECOMMENDATIONS_START);
  if (start >= 0) return streamed.slice(0, start);

  let partialLength = 0;
  for (let length = 1; length < STREAM_RECOMMENDATIONS_START.length; length += 1) {
    if (streamed.endsWith(STREAM_RECOMMENDATIONS_START.slice(0, length))) {
      partialLength = length;
    }
  }
  return partialLength ? streamed.slice(0, -partialLength) : streamed;
}

export function parseRecommendationFrame(streamed: string) {
  const start = streamed.indexOf(STREAM_RECOMMENDATIONS_START);
  if (start < 0) return { content: streamed, recommendations: [] as NextStepRecommendation[] };

  const jsonStart = start + STREAM_RECOMMENDATIONS_START.length;
  const end = streamed.indexOf(STREAM_RECOMMENDATIONS_END, jsonStart);
  if (end < 0 || streamed.slice(end + STREAM_RECOMMENDATIONS_END.length).trim()) {
    return {
      content: streamed.slice(0, start),
      recommendations: [] as NextStepRecommendation[],
    };
  }

  try {
    const parsed: unknown = JSON.parse(streamed.slice(jsonStart, end));
    return {
      content: streamed.slice(0, start),
      recommendations: readRecommendations(parsed),
    };
  } catch {
    return {
      content: streamed.slice(0, start),
      recommendations: [] as NextStepRecommendation[],
    };
  }
}
