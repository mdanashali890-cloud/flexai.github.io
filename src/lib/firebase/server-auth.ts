import type { NextRequest } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";

export type VerifiedFirebaseUser = {
  uid: string;
  email?: string;
  name?: string;
  photoURL?: string;
  isAnonymous?: boolean;
};

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  try {
    const user = await getFirebaseAdminAuth().verifyIdToken(idToken, true);
    return {
      uid: user.uid,
      email: user.email,
      name: user.name,
      photoURL: user.picture,
      isAnonymous: user.firebase?.sign_in_provider === "anonymous",
    };
  } catch {
    return null;
  }
}

export async function verifyFirebaseRequest(request: NextRequest) {
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const cookie = request.cookies.get("firebase_session")?.value;
  const token = bearer || cookie;
  if (!token) return null;
  return verifyFirebaseIdToken(token);
}
