import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
  type Timestamp,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { ChatMessage, Conversation } from "@/lib/types";
import { getDefaultModeId, isModeId, type ModeId } from "@/lib/ai/modes";
import { readRecommendations } from "@/lib/ai/recommendations";

export type FirebaseSettings = {
  theme: "dark" | "light";
  themeMode: "dark" | "light" | "system";
  themePreset: "midnight" | "warm" | "ocean" | "aurora" | "light" | "system";
  language: string;
  defaultModeId: ModeId;
  defaultProvider: "groq" | "nvidia";
  defaultModel: string;
  voiceEnabled: boolean;
  memoryEnabled: boolean;
  memoryEntries: string[];
  personalization: {
    nickname: string;
    role: string;
    tone: string;
    instructions: string;
  };
  preferences: Record<string, boolean | string>;
};

export async function ensureFirebaseProfile(db: Firestore, user: User, name?: string) {
  const profileRef = doc(db, "users", user.uid);
  const profile = await getDoc(profileRef);
  if (!profile.exists()) {
    await setDoc(profileRef, {
      uid: user.uid,
      name: name || user.displayName || "",
      email: user.email ?? "",
      photoURL: user.photoURL ?? "",
      preferredLanguage: "English",
      createdAt: serverTimestamp(),
    });
  } else {
    await setDoc(profileRef, {
      name: name || user.displayName || profile.data().name || "",
      email: user.email ?? "",
      photoURL: user.photoURL ?? "",
    }, { merge: true });
  }

  const settingsRef = doc(db, "user_settings", user.uid);
  const settings = await getDoc(settingsRef);
  if (!settings.exists()) {
    await setDoc(settingsRef, {
      theme: "dark",
      themeMode: "dark",
      themePreset: "midnight",
      language: "English",
      defaultProvider: "nvidia",
      defaultModel: "",
      voiceEnabled: true,
      memoryEnabled: true,
      memoryEntries: [],
      personalization: {
        nickname: "",
        role: "",
        tone: "balanced",
        instructions: "",
      },
      preferences: { defaultModeId: getDefaultModeId() },
    });
  }
}

export async function getFirebaseSettings(db: Firestore, uid: string): Promise<FirebaseSettings> {
  const snapshot = await getDoc(doc(db, "user_settings", uid));
  const data = snapshot.data();
  return {
    theme: data?.theme === "light" ? "light" : "dark",
    themeMode: data?.themeMode === "light" || data?.themeMode === "system"
      ? data.themeMode
      : "dark",
    themePreset:
      data?.themePreset === "warm" ||
      data?.themePreset === "ocean" ||
      data?.themePreset === "aurora" ||
      data?.themePreset === "light" ||
      data?.themePreset === "system"
        ? data.themePreset
        : "midnight",
    language: typeof data?.language === "string" ? data.language : "English",
    defaultModeId: isModeId(data?.preferences?.defaultModeId)
      ? data.preferences.defaultModeId
      : getDefaultModeId(),
    defaultProvider: data?.defaultProvider === "groq" ? "groq" : "nvidia",
    defaultModel: typeof data?.defaultModel === "string" ? data.defaultModel : "",
    voiceEnabled: data?.voiceEnabled !== false,
    memoryEnabled: data?.memoryEnabled !== false,
    memoryEntries: Array.isArray(data?.memoryEntries)
      ? data.memoryEntries.filter((entry: unknown): entry is string =>
          typeof entry === "string",
        )
      : [],
    personalization:
      data?.personalization && typeof data.personalization === "object"
        ? {
            nickname: typeof data.personalization.nickname === "string"
              ? data.personalization.nickname
              : "",
            role: typeof data.personalization.role === "string"
              ? data.personalization.role
              : "",
            tone: typeof data.personalization.tone === "string"
              ? data.personalization.tone
              : "balanced",
            instructions: typeof data.personalization.instructions === "string"
              ? data.personalization.instructions
              : "",
          }
        : {
            nickname: "",
            role: "",
            tone: "balanced",
            instructions: "",
          },
    preferences: data?.preferences && typeof data.preferences === "object"
      ? data.preferences as Record<string, boolean | string>
      : {},
  };
}

export async function saveFirebaseProfile(
  db: Firestore,
  uid: string,
  profile: { name: string; photoURL: string },
) {
  await setDoc(doc(db, "users", uid), profile, { merge: true });
}

export async function saveFirebaseSettings(
  db: Firestore,
  uid: string,
  settings: FirebaseSettings,
) {
  const { defaultModeId, ...persistedSettings } = settings;
  await setDoc(doc(db, "user_settings", uid), {
    ...persistedSettings,
    preferences: {
      ...settings.preferences,
      defaultModeId,
    },
  }, { merge: true });
}

function timestampToIso(value: unknown) {
  return value && typeof value === "object" && "toDate" in value
    ? (value as Timestamp).toDate().toISOString()
    : new Date().toISOString();
}

export async function listFirebaseConversations(db: Firestore, uid: string): Promise<Conversation[]> {
  const snapshot = await getDocs(
    query(collection(db, "conversations"), where("userId", "==", uid)),
  );
  return snapshot.docs
    .map((item) => ({
      id: item.id,
      title: String(item.data().title ?? "New conversation"),
      updated_at: timestampToIso(item.data().updatedAt),
      modeId: isModeId(item.data().modeId)
        ? item.data().modeId
        : getDefaultModeId(),
    }))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function createFirebaseConversation(
  db: Firestore,
  uid: string,
  title: string,
) {
  const ref = doc(collection(db, "conversations"));
  await setDoc(ref, {
    conversationId: ref.id,
    userId: uid,
    title,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function loadFirebaseMessages(db: Firestore, conversationId: string): Promise<ChatMessage[]> {
  const snapshot = await getDocs(
    query(
      collection(db, "conversations", conversationId, "messages"),
      orderBy("createdAt", "asc"),
    ),
  );
  return snapshot.docs.map((item) => {
    const data = item.data();
    const recommendations = readRecommendations(data.recommendations);
    return {
      id: item.id,
      role: data.role === "assistant" ? "assistant" : "user",
      content: String(data.content ?? ""),
      created_at: timestampToIso(data.createdAt),
      model: typeof data.model === "string" ? data.model : undefined,
      provider: typeof data.provider === "string" ? data.provider : undefined,
      recommendations: recommendations.length ? recommendations : undefined,
    };
  });
}

export async function saveFirebaseMessage(
  db: Firestore,
  conversationId: string,
  content: string,
  model?: string,
  provider?: string,
) {
  const message: Record<string, unknown> = {
    role: "user",
    content,
    createdAt: serverTimestamp(),
  };
  if (model) message.model = model;
  if (provider) message.provider = provider;
  await addDoc(collection(db, "conversations", conversationId, "messages"), message);
}

export async function renameFirebaseConversation(
  db: Firestore,
  conversationId: string,
  title: string,
) {
  await updateDoc(doc(db, "conversations", conversationId), { title });
}

export async function deleteFirebaseConversation(conversationId: string) {
  const response = await fetch(
    `/api/firebase/conversations/${encodeURIComponent(conversationId)}`,
    { method: "DELETE" },
  );
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error ?? "Unable to delete conversation.");
  }
}
