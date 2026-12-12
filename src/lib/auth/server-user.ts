import type { NextRequest } from "next/server";
import { verifyFirebaseRequest } from "@/lib/firebase/server-auth";

export async function getAuthenticatedUserId(request: NextRequest) {
  const firebaseUser = await verifyFirebaseRequest(request);
  return firebaseUser?.uid ?? null;
}
