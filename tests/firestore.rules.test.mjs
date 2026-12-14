import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";

const testEnv = await initializeTestEnvironment({
  projectId: "flex-ai12",
  firestore: {
    rules: readFileSync("firestore.rules", "utf8"),
  },
});

try {
  await testEnv.clearFirestore();

  const alice = testEnv.authenticatedContext("alice").firestore();
  const bob = testEnv.authenticatedContext("bob").firestore();
  const anonymous = testEnv.unauthenticatedContext().firestore();

  const profile = {
    uid: "alice",
    name: "Alice",
    email: "alice@example.com",
    photoURL: "",
    preferredLanguage: "English",
    createdAt: serverTimestamp(),
  };

  await assertSucceeds(setDoc(doc(alice, "users", "alice"), profile));
  await assertSucceeds(getDoc(doc(alice, "users", "alice")));
  await assertFails(getDoc(doc(bob, "users", "alice")));
  await assertFails(setDoc(doc(alice, "users", "bob"), {
    ...profile,
    uid: "bob",
  }));
  await assertSucceeds(updateDoc(doc(alice, "users", "alice"), {
    name: "Alice Updated",
  }));
  await assertFails(updateDoc(doc(alice, "users", "alice"), {
    uid: "bob",
  }));
  await assertFails(deleteDoc(doc(alice, "users", "alice")));

  const inventoryRef = doc(alice, "users", "alice", "shop_inventory", "item-a");
  await assertFails(getDoc(inventoryRef));
  await assertFails(setDoc(inventoryRef, {
    name: "",
    quantity: -1,
    unitPricePaise: 2500,
  }));
  await assertFails(getDoc(doc(bob, "users", "alice", "shop_sales", "sale-a")));
  await assertFails(setDoc(doc(alice, "users", "alice", "shop_expenses", "expense-a"), {
    description: "Delivery",
    amountPaise: 12000,
    createdAt: serverTimestamp(),
  }));

  await assertSucceeds(setDoc(doc(alice, "user_settings", "alice"), {
    theme: "dark",
    themeMode: "dark",
    themePreset: "midnight",
    language: "English",
    defaultProvider: "groq",
    defaultModel: "openai/gpt-oss-20b",
    voiceEnabled: true,
    memoryEnabled: true,
    memoryEntries: ["I prefer concise answers."],
    personalization: {
      nickname: "Alex",
      role: "Developer",
      tone: "concise",
      instructions: "Use examples.",
    },
    preferences: {},
  }));
  await assertFails(getDoc(doc(bob, "user_settings", "alice")));

  await assertFails(setDoc(doc(alice, "usage_limits", "alice"), {
    plan: "free",
    dailyMessages: 0,
    dailyLimit: 20,
    periodDate: "2026-12-12",
  }));
  await assertSucceeds(getDoc(doc(alice, "usage_limits", "alice")));
  await assertFails(getDoc(doc(bob, "usage_limits", "alice")));
  await assertSucceeds(getDoc(doc(alice, "subscriptions", "alice")));
  await assertFails(getDoc(doc(bob, "subscriptions", "alice")));
  await assertFails(setDoc(doc(alice, "subscriptions", "alice"), {
    status: "active",
  }));

  const conversation = {
    conversationId: "conversation-a",
    userId: "alice",
    title: "Test conversation",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await assertSucceeds(
    setDoc(doc(alice, "conversations", "conversation-a"), conversation),
  );
  await assertSucceeds(getDoc(doc(alice, "conversations", "conversation-a")));
  await assertFails(getDoc(doc(bob, "conversations", "conversation-a")));
  await assertFails(
    setDoc(doc(alice, "conversations", "conversation-b"), {
      ...conversation,
      conversationId: "conversation-b",
      userId: "bob",
    }),
  );
  await assertSucceeds(
    updateDoc(doc(alice, "conversations", "conversation-a"), {
      title: "Renamed",
    }),
  );
  await assertFails(
    updateDoc(doc(alice, "conversations", "conversation-a"), {
      userId: "bob",
    }),
  );

  const messageRef = doc(
    alice,
    "conversations",
    "conversation-a",
    "messages",
    "message-a",
  );
  await assertSucceeds(setDoc(messageRef, {
    role: "user",
    content: "Hello FLEX",
    createdAt: serverTimestamp(),
    attachments: [{
      id: "attachment-a",
      name: "notes.txt",
      type: "document",
      mimeType: "text/plain",
      size: 100,
      storagePath: "users/alice/attachments/conversation-a/attachment-a-notes.txt",
      downloadUrl: "https://firebasestorage.googleapis.com/example",
    }],
  }));
  await assertSucceeds(getDoc(messageRef));
  await assertFails(getDoc(doc(bob, "conversations", "conversation-a", "messages", "message-a")));
  await assertFails(setDoc(
    doc(alice, "conversations", "conversation-a", "messages", "assistant-a"),
    {
      role: "assistant",
      content: "Client-created assistant response",
      createdAt: serverTimestamp(),
    },
  ));
  await assertFails(updateDoc(messageRef, { content: "Changed" }));
  await assertFails(deleteDoc(messageRef));

  await assertFails(getDoc(doc(anonymous, "users", "alice")));
  await assertFails(getDoc(doc(anonymous, "conversations", "conversation-a")));
  await assertFails(getDoc(doc(alice, "unknown_collection", "unknown-document")));

  await assertSucceeds(
    setDoc(doc(alice, "conversations", "conversation-c"), {
      ...conversation,
      conversationId: "conversation-c",
    }),
  );
  await assertSucceeds(
    setDoc(doc(collection(alice, "conversations", "conversation-c", "messages"), "message-c"), {
      role: "user",
      content: "Another message",
      createdAt: serverTimestamp(),
    }),
  );

  console.log("Firestore rules tests passed.");
} finally {
  await testEnv.cleanup();
}
