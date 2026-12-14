import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/server-auth";
import { ToolWorkspace } from "@/components/tool-workspace";

export const instant = false;

export default async function EducationPage() {
  const session = (await cookies()).get("firebase_session")?.value;
  if (!session || !(await verifyFirebaseIdToken(session))) redirect("/login");
  return (
    <ToolWorkspace
      title="Education Assistant"
      description="Learn concepts with clear explanations and practice questions."
      placeholder="What do you want to learn?"
      tool="study"
    />
  );
}
