import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { readFileSync } from "node:fs";

function normalizePrivateKey(privateKey: string) {
  return privateKey.replace(/\\n/g, "\n").replace(/\\r/g, "\r");
}

function hasAppHostingCredentials() {
  return Boolean(
    process.env.K_SERVICE ||
    process.env.FIREBASE_CONFIG ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS,
  );
}

function getFirebaseAdminApp() {
  if (getApps().length) return getApp();

  const serviceAccountPath =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim() ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (serviceAccountPath) {
    try {
      const serviceAccount = JSON.parse(
        readFileSync(serviceAccountPath, "utf8"),
      ) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (
        !serviceAccount.project_id ||
        !serviceAccount.client_email ||
        !serviceAccount.private_key
      ) {
        throw new Error("Required service-account fields are missing.");
      }
      return initializeApp({
        credential: cert({
          projectId: serviceAccount.project_id!,
          clientEmail: serviceAccount.client_email!,
          privateKey: serviceAccount.private_key!,
        }),
        projectId: serviceAccount.project_id,
      });
    } catch {
      throw new Error(
        "Firebase Admin service-account file is invalid or unreadable. Check FIREBASE_SERVICE_ACCOUNT_PATH.",
      );
    }
  }

  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (json) {
    try {
      return initializeApp({ credential: cert(JSON.parse(json)) });
    } catch {
      throw new Error(
        "Firebase Admin JSON is invalid. Check FIREBASE_SERVICE_ACCOUNT_JSON.",
      );
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();
  const localCredentialValues = [projectId, clientEmail, privateKey];

  if (localCredentialValues.some(Boolean)) {
    const missing = [
      !projectId && "FIREBASE_PROJECT_ID",
      !clientEmail && "FIREBASE_CLIENT_EMAIL",
      !privateKey && "FIREBASE_PRIVATE_KEY",
    ].filter(Boolean);

    if (missing.length > 0) {
      throw new Error(
        `Firebase Admin credentials are incomplete. Missing: ${missing.join(", ")}.`,
      );
    }

    return initializeApp({
      credential: cert({
        projectId: projectId!,
        clientEmail: clientEmail!,
        privateKey: normalizePrivateKey(privateKey!),
      }),
      projectId,
    });
  }

  if (hasAppHostingCredentials()) {
    return initializeApp();
  }

  throw new Error(
    "Firebase Admin is not configured. Set FIREBASE_PROJECT_ID, " +
      "FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY for local development, " +
      "or deploy to Firebase App Hosting with Application Default Credentials.",
  );
}

export function getFirebaseAdminAuth() {
  return getAuth(getFirebaseAdminApp());
}

export function getFirebaseAdminFirestore() {
  return getFirestore(getFirebaseAdminApp());
}

export function getFirebaseAdminStorage() {
  return getStorage(getFirebaseAdminApp());
}
