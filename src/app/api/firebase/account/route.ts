import { NextRequest, NextResponse } from "next/server";
import {
  getFirebaseAdminAuth,
  getFirebaseAdminFirestore,
  getFirebaseAdminStorage,
} from "@/lib/firebase/admin";
import { verifyFirebaseRequest } from "@/lib/firebase/server-auth";

export async function DELETE(request: NextRequest) {
  const decoded = await verifyFirebaseRequest(request);
  if (!decoded) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const db = getFirebaseAdminFirestore();
    const conversations = await db
      .collection("conversations")
      .where("userId", "==", decoded.uid)
      .get();

    await Promise.all(
      conversations.docs.map((conversation) => db.recursiveDelete(conversation.ref)),
    );
    await Promise.all([
      db.doc(`users/${decoded.uid}`).delete(),
      db.doc(`user_settings/${decoded.uid}`).delete(),
      db.doc(`usage_limits/${decoded.uid}`).delete(),
      db.doc(`subscriptions/${decoded.uid}`).delete(),
    ]);
    try {
      const bucket = getFirebaseAdminStorage().bucket();
      await bucket.deleteFiles({ prefix: `users/${decoded.uid}/` });
    } catch (error) {
      console.warn("Firebase Storage cleanup failed", error);
    }
    await getFirebaseAdminAuth().deleteUser(decoded.uid);

    const response = NextResponse.json({ ok: true });
    response.cookies.delete("firebase_session");
    return response;
  } catch (error) {
    console.error("Firebase account deletion failed", error);
    return NextResponse.json({ error: "Account deletion failed." }, { status: 500 });
  }
}
