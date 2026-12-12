import type { NextRequest } from "next/server";

type FirebaseLookupResponse = {
  users?: Array<{
    localId?: string;
    email?: string;
    displayName?: string;
    photoUrl?: string;
  }>;
};

export type VerifiedFirebaseUser = {
  uid: string;
  email?: string;
  name?: string;
  photoURL?: string;
};

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return null;

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        cache: "no-store",
      },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as FirebaseLookupResponse;
    const user = data.users?.[0];
    if (!user?.localId) return null;
    return {
      uid: user.localId,
      email: user.email,
      name: user.displayName,
      photoURL: user.photoUrl,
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
