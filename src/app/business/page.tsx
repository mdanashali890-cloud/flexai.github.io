import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/server-auth";
import { ToolWorkspace } from "@/components/tool-workspace";

export const instant = false;

export default async function BusinessPage() {
  const session = (await cookies()).get("firebase_session")?.value;
  if (!session || !(await verifyFirebaseIdToken(session))) redirect("/login");
  return (
    <ToolWorkspace
      title="Business Assistant"
      description="Plan, market, brainstorm, and improve business operations."
      placeholder="Describe a business challenge or idea..."
      tool="creative"
    />
  );
}
