import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/server-auth";
import { Profile } from "@/components/profile";

export const instant = false;

export default async function FirebaseProfilePage() {
  const cookieStore = await cookies();
  const session = cookieStore.get("firebase_session")?.value;
  if (!session) redirect("/login");

  const decoded = await verifyFirebaseIdToken(session);
  if (!decoded) redirect("/login");

  return (
    <Profile
      email={decoded.email ?? ""}
      name={decoded.name ?? ""}
      uid={decoded.uid}
      photoURL={decoded.photoURL}
    />
  );
}
