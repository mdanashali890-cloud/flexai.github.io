import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth/server-user";
import {
  consumeUsage,
  getUsageStatus,
} from "@/lib/firebase/usage";

const requests = new Map<string, { count: number; reset: number }>();

function rateLimit(key: string) {
  const now = Date.now();
  const record = requests.get(key);
  if (!record || now > record.reset) {
    requests.set(key, { count: 1, reset: now + 60_000 });
    return true;
  }
  if (record.count >= 5) return false;
  record.count += 1;
  return true;
}

function isAspectRatio(value: unknown): value is "1:1" | "16:9" | "9:16" {
  return value === "1:1" || value === "16:9" || value === "9:16";
}

async function fetchGeneratedImage(
  prompt: string,
  dimensions: { width: number; height: number },
  signal: AbortSignal,
) {
  const encodedPrompt = encodeURIComponent(prompt);
  const urls = [
    `https://image.pollinations.ai/prompt/${encodedPrompt}` +
      `?width=${dimensions.width}&height=${dimensions.height}&nologo=true`,
    `https://image.pollinations.ai/prompt/${encodedPrompt}?nologo=true`,
  ];

  let lastStatus = 0;
  for (const url of urls) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await fetch(url, {
          cache: "no-store",
          signal,
        });
        if (response.ok) return response;
        lastStatus = response.status;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") throw error;
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 1_000));
      }
    }
  }

  return { ok: false, status: lastStatus } as const;
}

export async function POST(request: NextRequest) {
  const userId = await getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!rateLimit(userId)) {
    return NextResponse.json({ error: "Too many image requests. Please wait a minute." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  const aspectRatio = body?.aspectRatio;
  if (!prompt || prompt.length > 2_000) {
    return NextResponse.json({ error: "Enter an image prompt under 2,000 characters." }, { status: 400 });
  }
  if (!isAspectRatio(aspectRatio)) {
    return NextResponse.json({ error: "Choose a supported image aspect ratio." }, { status: 400 });
  }

  try {
    const usage = await getUsageStatus(userId);
    if (usage.dailyMessages >= usage.dailyLimit) {
      return NextResponse.json({
        error: "Daily usage limit reached. Try again tomorrow.",
        resetAt: usage.resetAt,
      }, { status: 429 });
    }
  } catch (error) {
    console.error("Image usage limit check failed", error);
    return NextResponse.json({ error: "Unable to verify usage limits." }, { status: 503 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);
  request.signal.addEventListener("abort", () => controller.abort(), { once: true });

  try {
    const dimensions = aspectRatio === "16:9"
      ? { width: 1024, height: 576 }
      : aspectRatio === "9:16"
        ? { width: 576, height: 1024 }
        : { width: 1024, height: 1024 };
    const response = await fetchGeneratedImage(
      prompt,
      dimensions,
      controller.signal,
    );

    if (!response.ok) {
      console.error("Image generation failed", response.status);
      return NextResponse.json({
        error: "The image service could not generate this image.",
      }, { status: 502 });
    }

    const mediaType =
      response.headers.get("content-type")?.split(";")[0] ?? "image/jpeg";
    const bytes = Buffer.from(await response.arrayBuffer());
    await consumeUsage(userId);
    return NextResponse.json({
      url: `data:${mediaType};base64,${bytes.toString("base64")}`,
      mediaType,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json({ error: "Image generation timed out." }, { status: 504 });
    }
    console.error("Image generation failed", error);
    return NextResponse.json({ error: "Unable to generate this image." }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
