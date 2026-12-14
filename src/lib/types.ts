import type { ModeId } from "@/lib/ai/modes";
import type { NextStepRecommendation } from "@/lib/ai/recommendations";

export type ChatMessage = {
  id?: string;
  role: "user" | "assistant";
  content: string;
  created_at?: string;
  model?: string;
  provider?: string;
  attachments?: AttachmentMetadata[];
  recommendations?: NextStepRecommendation[];
};

export type AttachmentMetadata = {
  id: string;
  name: string;
  type: "document" | "image";
  mimeType: string;
  size: number;
  storagePath: string;
  downloadUrl: string;
  extractedText?: string;
};

export type Conversation = {
  id: string;
  title: string;
  updated_at: string;
  modeId: ModeId;
};

export type UserPreferences = {
  preferred_language: string;
  theme: "dark" | "light";
};
