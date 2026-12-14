import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/server-auth";
import { ToolWorkspace } from "@/components/tool-workspace";

export const instant = false;

export default async function CodingPage() {
  const session = (await cookies()).get("firebase_session")?.value;
  if (!session || !(await verifyFirebaseIdToken(session))) redirect("/login");
  return (
    <ToolWorkspace
      title="Coding Assistant"
      description="Generate, explain, review, and debug code."
      placeholder="Paste code or describe an error..."
      tool="coding"
    />
  );
}
