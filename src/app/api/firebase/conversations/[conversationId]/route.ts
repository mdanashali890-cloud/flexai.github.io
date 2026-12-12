import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdminFirestore } from "@/lib/firebase/admin";
import { verifyFirebaseRequest } from "@/lib/firebase/server-auth";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const decoded = await verifyFirebaseRequest(request);
  if (!decoded) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { conversationId } = await params;
  if (!conversationId || conversationId.length > 128) {
    return NextResponse.json({ error: "Invalid conversation." }, { status: 400 });
  }

  try {
    const db = getFirebaseAdminFirestore();
    const conversationRef = db.doc(`conversations/${conversationId}`);
    const conversation = await conversationRef.get();
    if (!conversation.exists) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }
    if (conversation.data()?.userId !== decoded.uid) {
      return NextResponse.json({ error: "Conversation access denied." }, { status: 403 });
    }

    await db.recursiveDelete(conversationRef);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Firebase conversation deletion failed", error);
    return NextResponse.json({ error: "Unable to delete conversation." }, { status: 500 });
  }
}
