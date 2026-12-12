import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth/server-user";
import { getUsageStatus } from "@/lib/firebase/usage";

export async function GET(request: NextRequest) {
  const uid = await getAuthenticatedUserId(request);
  if (!uid) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    return NextResponse.json(await getUsageStatus(uid));
  } catch (error) {
    console.error("Usage status failed", error);
    return NextResponse.json({ error: "Unable to load usage status." }, { status: 503 });
  }
}
