import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/server-auth";
import { ToolWorkspace } from "@/components/tool-workspace";

export const instant = false;

export default async function DocumentsPage() {
  const session = (await cookies()).get("firebase_session")?.value;
  if (!session || !(await verifyFirebaseIdToken(session))) redirect("/login");
  return (
    <ToolWorkspace
      title="Document Assistant"
      description="Upload a PDF, TXT, or DOCX file and ask questions about it."
      placeholder="Summarize the document or ask a question..."
      tool="study"
      documentMode
    />
  );
}
