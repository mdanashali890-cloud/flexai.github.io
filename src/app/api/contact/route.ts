import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdminFirestore } from "@/lib/firebase/admin";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (name.length < 2 || name.length > 100 || !email.includes("@") || email.length > 254 || message.length < 10 || message.length > 5000) {
    return NextResponse.json({ error: "Please enter a valid name, email, and message." }, { status: 400 });
  }

  try {
    await getFirebaseAdminFirestore().collection("contact_messages").add({
      name,
      email,
      message,
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("Contact storage failed", error);
    return NextResponse.json({ error: "Unable to store your message." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
