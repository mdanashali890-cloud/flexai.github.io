import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth/server-user";
import { consumeUsage, getUsageStatus } from "@/lib/firebase/usage";

type SearchResult = {
  title: string;
  url: string;
  snippet: string;
};

const requests = new Map<string, { count: number; reset: number }>();

function rateLimit(key: string) {
  const now = Date.now();
  const record = requests.get(key);
  if (!record || now > record.reset) {
    requests.set(key, { count: 1, reset: now + 60_000 });
    return true;
  }
  if (record.count >= 10) return false;
  record.count += 1;
  return true;
}

async function searchWithTavily(query: string): Promise<SearchResult[]> {
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: process.env.TAVILY_API_KEY,
      query,
      search_depth: "basic",
      max_results: 8,
      include_answer: false,
    }),
  });
  if (!response.ok) throw new Error("Tavily search failed.");
  const data = await response.json() as {
    results?: Array<{ title?: string; url?: string; content?: string }>;
  };
  return (data.results ?? [])
    .filter((item) => item.url)
    .map((item) => ({
      title: item.title ?? "Untitled result",
      url: item.url!,
      snippet: item.content ?? "",
    }));
}

async function searchWithBrave(query: string): Promise<SearchResult[]> {
  const response = await fetch(
    `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=8`,
    {
      headers: {
        Accept: "application/json",
        "X-Subscription-Token": process.env.BRAVE_SEARCH_API_KEY ?? "",
      },
    },
  );
  if (!response.ok) throw new Error("Brave search failed.");
  const data = await response.json() as {
    web?: { results?: Array<{ title?: string; url?: string; description?: string }> };
  };
  return (data.web?.results ?? [])
    .filter((item) => item.url)
    .map((item) => ({
      title: item.title ?? "Untitled result",
      url: item.url!,
      snippet: item.description ?? "",
    }));
}

export async function POST(request: NextRequest) {
  const userId = await getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!rateLimit(userId)) {
    return NextResponse.json({ error: "Too many searches. Please wait a minute." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (!query || query.length > 500) {
    return NextResponse.json({ error: "Enter a search query under 500 characters." }, { status: 400 });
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
    console.error("Search usage limit check failed", error);
    return NextResponse.json({ error: "Unable to verify usage limits." }, { status: 503 });
  }

  try {
    if (process.env.TAVILY_API_KEY) {
      const results = await searchWithTavily(query);
      await consumeUsage(userId);
      return NextResponse.json({
        provider: "tavily",
        results,
      });
    }
    if (process.env.BRAVE_SEARCH_API_KEY) {
      const results = await searchWithBrave(query);
      await consumeUsage(userId);
      return NextResponse.json({
        provider: "brave",
        results,
      });
    }
    return NextResponse.json({
      error: "Search is not configured.",
      setupRequired: true,
      required: ["TAVILY_API_KEY", "BRAVE_SEARCH_API_KEY"],
    }, { status: 503 });
  } catch (error) {
    console.error("Search provider failed", error);
    return NextResponse.json({ error: "The search provider could not complete the request." }, { status: 502 });
  }
}
