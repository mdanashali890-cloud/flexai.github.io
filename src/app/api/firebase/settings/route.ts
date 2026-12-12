import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdminFirestore } from "@/lib/firebase/admin";
import { verifyFirebaseRequest } from "@/lib/firebase/server-auth";

const themePresets = ["midnight", "warm", "ocean", "aurora", "light", "system"];
const providers = ["groq", "openrouter", "nvidia", "ollama"];
const tones = ["balanced", "concise", "friendly", "professional", "creative"];

function isText(value: unknown, maxLength: number) {
  return typeof value === "string" && value.length <= maxLength;
}

export async function POST(request: NextRequest) {
  const decoded = await verifyFirebaseRequest(request);
  if (!decoded) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const settings = body?.settings;
  const profile = body?.profile;

  if (
    !settings ||
    typeof settings !== "object" ||
    !["dark", "light"].includes(settings.theme) ||
    !["dark", "light", "system"].includes(settings.themeMode) ||
    !themePresets.includes(settings.themePreset) ||
    !isText(settings.language, 40) ||
    !providers.includes(settings.defaultProvider) ||
    !isText(settings.defaultModel, 128) ||
    typeof settings.voiceEnabled !== "boolean" ||
    typeof settings.memoryEnabled !== "boolean" ||
    !Array.isArray(settings.memoryEntries) ||
    settings.memoryEntries.length > 100 ||
    settings.memoryEntries.some((entry: unknown) =>
      !isText(entry, 500),
    ) ||
    !settings.personalization ||
    typeof settings.personalization !== "object" ||
    !isText(settings.personalization.nickname, 80) ||
    !isText(settings.personalization.role, 160) ||
    !tones.includes(settings.personalization.tone) ||
    !isText(settings.personalization.instructions, 2000) ||
    !profile ||
    typeof profile !== "object" ||
    !isText(profile.name, 100) ||
    !isText(profile.photoURL, 2048)
  ) {
    return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
  }

  try {
    const db = getFirebaseAdminFirestore();
    await Promise.all([
      db.doc(`user_settings/${decoded.uid}`).set(settings, { merge: true }),
      db.doc(`users/${decoded.uid}`).set(profile, { merge: true }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Firebase settings save failed", error);
    return NextResponse.json({ error: "Unable to save settings." }, { status: 503 });
  }
}
