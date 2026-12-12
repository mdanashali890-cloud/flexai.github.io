import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdminFirestore } from "@/lib/firebase/admin";

export type UsageStatus = {
  plan: "free";
  dailyMessages: number;
  dailyLimit: number;
  periodDate: string;
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function configuredDailyLimit() {
  const value = Number(process.env.FREE_DAILY_MESSAGE_LIMIT ?? "20");
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 20;
}

export async function getUsageStatus(uid: string): Promise<UsageStatus> {
  const db = getFirebaseAdminFirestore();
  const ref = db.doc(`usage_limits/${uid}`);
  const snapshot = await ref.get();
  const data = snapshot.data();
  const periodDate = today();
  const dailyLimit = configuredDailyLimit();

  if (
    !snapshot.exists ||
    data?.periodDate !== periodDate ||
    typeof data?.dailyMessages !== "number"
  ) {
    const status: UsageStatus = {
      plan: "free",
      dailyMessages: 0,
      dailyLimit,
      periodDate,
    };
    await ref.set({
      ...status,
      updatedAt: FieldValue.serverTimestamp(),
    });
    return status;
  }

  return {
    plan: "free",
    dailyMessages: data.dailyMessages,
    dailyLimit:
      typeof data.dailyLimit === "number" ? data.dailyLimit : dailyLimit,
    periodDate,
  };
}

export async function consumeUsage(uid: string) {
  const status = await getUsageStatus(uid);
  if (status.dailyMessages >= status.dailyLimit) {
    throw new Error("Daily usage limit reached. Try again tomorrow.");
  }

  const db = getFirebaseAdminFirestore();
  await db.doc(`usage_limits/${uid}`).update({
    dailyMessages: status.dailyMessages + 1,
    updatedAt: FieldValue.serverTimestamp(),
  });
}
