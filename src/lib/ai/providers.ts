export type Provider = "groq" | "nvidia";

export type ProviderConfig = {
  apiKey?: string;
  endpoint: string;
  model: string;
  models: string[];
  visionModel?: string;
};

function parseModels(primary: string | undefined, list: string | undefined) {
  const values = [
    primary,
    ...(list?.split(",").map((value) => value.trim()) ?? []),
  ].filter((value): value is string => Boolean(value));
  return [...new Set(values)];
}

export const providerConfigs: Record<Provider, ProviderConfig> = {
  groq: {
    apiKey: process.env.GROQ_API_KEY,
    endpoint: process.env.GROQ_API_ENDPOINT ?? "https://api.groq.com/openai/v1/chat/completions",
    model: process.env.GROQ_MODEL ?? "openai/gpt-oss-20b",
    models: parseModels(process.env.GROQ_MODEL, process.env.GROQ_MODELS),
    visionModel: process.env.GROQ_VISION_MODEL,
  },
  nvidia: {
    apiKey: process.env.NVIDIA_API_KEY,
    endpoint: process.env.NVIDIA_API_ENDPOINT ?? "https://integrate.api.nvidia.com/v1/chat/completions",
    model: process.env.NVIDIA_MODEL ?? "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
    models: parseModels(process.env.NVIDIA_MODEL, process.env.NVIDIA_MODELS),
    visionModel: process.env.NVIDIA_VISION_MODEL,
  },
};

export function isProvider(value: unknown): value is Provider {
  return typeof value === "string" && Object.hasOwn(providerConfigs, value);
}
