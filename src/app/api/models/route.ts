import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth/server-user";
import { providerConfigs } from "@/lib/ai/providers";

export async function GET(request: NextRequest) {
  const uid = await getAuthenticatedUserId(request);
  if (!uid) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const available = Object.fromEntries(
    Object.entries(providerConfigs)
      .filter(([, config]) => Boolean(config.apiKey))
      .map(([provider, config]) => [
        provider,
        {
          defaultModel: config.model,
          models: config.models,
          visionAvailable: Boolean(config.visionModel),
        },
      ]),
  );

  return NextResponse.json(available);
}
