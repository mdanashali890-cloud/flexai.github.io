import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/server-auth";
import { SettingsPage } from "@/components/settings-page";

export const instant = false;

export default async function SettingsRoute() {
  const cookieStore = await cookies();
  const session = cookieStore.get("firebase_session")?.value;
  if (!session) redirect("/login");

  const decoded = await verifyFirebaseIdToken(session);
  if (!decoded) redirect("/login");

  return (
    <SettingsPage
      uid={decoded.uid}
      email={decoded.email ?? ""}
      name={decoded.name ?? ""}
    />
  );
}
