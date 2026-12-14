import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdminFirestore } from "@/lib/firebase/admin";

export type UsageStatus = {
  plan: "free" | "premium";
  dailyMessages: number;
  dailyLimit: number;
  periodDate: string;
  remaining: number;
  resetAt: string;
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function configuredDailyLimit() {
  const value = Number(process.env.FREE_DAILY_MESSAGE_LIMIT ?? "20");
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 20;
}

function premiumDailyLimit() {
  const value = Number(process.env.PREMIUM_DAILY_MESSAGE_LIMIT ?? "100");
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 100;
}

async function getActivePlan(db: ReturnType<typeof getFirebaseAdminFirestore>, uid: string) {
  const snapshot = await db.doc(`subscriptions/${uid}`).get();
  if (!snapshot.exists) return "free" as const;

  const data = snapshot.data();
  if (data?.status !== "active") return "free" as const;

  const expiresAt = data.expiresAt;
  if (expiresAt && typeof expiresAt.toDate === "function") {
    if (expiresAt.toDate().getTime() <= Date.now()) return "free" as const;
  }
  return "premium" as const;
}

function nextResetAt() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1))
    .toISOString();
}

export async function getUsageStatus(uid: string): Promise<UsageStatus> {
  const db = getFirebaseAdminFirestore();
  const ref = db.doc(`usage_limits/${uid}`);
  const snapshot = await ref.get();
  const data = snapshot.data();
  const periodDate = today();
  const plan = await getActivePlan(db, uid);
  const dailyLimit =
    plan === "premium" ? premiumDailyLimit() : configuredDailyLimit();
  const resetAt = nextResetAt();

  if (
    !snapshot.exists ||
    data?.periodDate !== periodDate ||
    typeof data?.dailyMessages !== "number"
  ) {
    const status: UsageStatus = {
      plan,
      dailyMessages: 0,
      dailyLimit,
      periodDate,
      remaining: dailyLimit,
      resetAt,
    };
    await ref.set({
      ...status,
      updatedAt: FieldValue.serverTimestamp(),
    });
    return status;
  }

  return {
    plan,
    dailyMessages: data.dailyMessages,
    dailyLimit,
    periodDate,
    remaining: Math.max(0, dailyLimit - data.dailyMessages),
    resetAt,
  };
}

export async function consumeUsage(uid: string) {
  const db = getFirebaseAdminFirestore();
  const ref = db.doc(`usage_limits/${uid}`);
  const periodDate = today();
  const plan = await getActivePlan(db, uid);
  const dailyLimit =
    plan === "premium" ? premiumDailyLimit() : configuredDailyLimit();

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.data();
    const needsReset =
      !snapshot.exists ||
      data?.periodDate !== periodDate ||
      typeof data?.dailyMessages !== "number";
    const current =
      needsReset
        ? 0
        : data.dailyMessages;
    const limit = dailyLimit;

    if (current >= limit) {
      throw new Error("Daily usage limit reached. Try again tomorrow.");
    }

    transaction.set(ref, {
      plan,
      dailyMessages: current + 1,
      dailyLimit: limit,
      periodDate,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}
