import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/server-auth";
import { ToolWorkspace } from "@/components/tool-workspace";

export const instant = false;

export default async function WritingPage() {
  const session = (await cookies()).get("firebase_session")?.value;
  if (!session || !(await verifyFirebaseIdToken(session))) redirect("/login");
  return (
    <ToolWorkspace
      title="Writing Assistant"
      description="Draft, rewrite, summarize, and improve professional writing."
      placeholder="Describe what you want to write..."
      tool="writing"
    />
  );
}
