import { NextRequest, NextResponse } from "next/server";
import { verifyFirebaseIdToken } from "@/lib/firebase/server-auth";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const idToken = typeof body?.idToken === "string" ? body.idToken : "";
  if (!idToken) {
    return NextResponse.json({ error: "Firebase ID token required." }, { status: 400 });
  }

  try {
    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified) {
      return NextResponse.json({ error: "Firebase authentication failed." }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true });
    response.cookies.set("firebase_session", idToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 14 * 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    console.error("Firebase session creation failed", error);
    return NextResponse.json({ error: "Firebase authentication failed." }, { status: 401 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete("firebase_session");
  return response;
}
