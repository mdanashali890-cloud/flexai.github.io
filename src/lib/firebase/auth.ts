import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { createFirebaseClient } from "@/lib/firebase/client";
import { ensureFirebaseProfile } from "@/lib/firebase/firestore";

export function firebaseErrorMessage(error: unknown) {
  const code = error instanceof Error && "code" in error
    ? String((error as Error & { code?: string }).code)
    : "";

  const messages: Record<string, string> = {
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/user-not-found": "No account was found with this email.",
    "auth/wrong-password": "Email or password is incorrect.",
    "auth/weak-password": "Use a password with at least 8 characters.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/popup-blocked": "Allow popups to use Google sign-in.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "auth/operation-not-allowed": "Guest sign-in is disabled in Firebase Authentication. Enable the Anonymous provider to use guest chat.",
    "auth/admin-restricted-operation": "Guest sign-in is disabled in Firebase Authentication. Enable the Anonymous provider to use guest chat.",
    "auth/credential-already-in-use": "This sign-in method belongs to another account. Your guest session is still separate.",
  };

  return messages[code] ?? (error instanceof Error ? error.message : "Firebase authentication failed.");
}

async function createProfile(user: User, name?: string) {
  const { db } = createFirebaseClient();
  try {
    await ensureFirebaseProfile(db, user, name);
  } catch (error) {
    sessionStorage.setItem(
      "flex-firebase-profile-warning",
      "Firebase login succeeded, but Firestore rules are not published yet. Profile and chat data are temporarily unavailable.",
    );
    console.error("Firebase profile setup failed", error);
  }
}

export async function registerFirebaseUser(email: string, password: string, name: string) {
  const { auth } = createFirebaseClient();
  const anonymousUser = auth.currentUser?.isAnonymous ? auth.currentUser : null;
  const credential = anonymousUser
    ? await linkWithCredential(
        anonymousUser,
        EmailAuthProvider.credential(email, password),
      )
    : await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName: name });
  await createProfile(credential.user, name);
  return credential.user;
}

export async function loginFirebaseUser(email: string, password: string) {
  const { auth } = createFirebaseClient();
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await createProfile(credential.user);
  return credential.user;
}

export async function loginFirebaseWithGoogle() {
  const { auth } = createFirebaseClient();
  const anonymousUser = auth.currentUser?.isAnonymous ? auth.currentUser : null;
  const provider = new GoogleAuthProvider();
  const credential = anonymousUser
    ? await linkWithPopup(anonymousUser, provider)
    : await signInWithPopup(auth, provider);
  await createProfile(credential.user);
  return credential.user;
}

export async function loginFirebaseGuestUser() {
  const { auth } = createFirebaseClient();
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  await createProfile(user, user.isAnonymous ? "Guest" : undefined);
  return user;
}

export async function sendFirebaseResetEmail(email: string) {
  const { auth } = createFirebaseClient();
  await sendPasswordResetEmail(auth, email, {
    url: `${location.origin}/reset-password`,
    handleCodeInApp: true,
  });
}

export async function logoutFirebaseUser() {
  const { auth } = createFirebaseClient();
  await signOut(auth);
}

export async function createFirebaseSession(idToken: string) {
  const response = await fetch("/api/firebase/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error ?? "Unable to create a secure Firebase session.");
  }
}
