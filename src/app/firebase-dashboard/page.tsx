import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/server-auth";
import { FirebaseDashboard } from "@/components/firebase-dashboard";

export const instant = false;

export default async function FirebaseDashboardPage() {
  const cookieStore = await cookies();
  const session = cookieStore.get("firebase_session")?.value;
  if (!session) redirect("/login");

  const decoded = await verifyFirebaseIdToken(session);
  if (!decoded) redirect("/login");

  return (
    <FirebaseDashboard
      user={{
        uid: decoded.uid,
        email: decoded.email ?? "",
        name: decoded.name ?? (decoded.isAnonymous ? "Guest" : ""),
      }}
    />
  );
}
