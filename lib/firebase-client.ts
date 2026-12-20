import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing required Firebase configuration: ${name}`);
  return value;
}

export function getFirebaseAuth() {
  const config = {
    apiKey: required("NEXT_PUBLIC_FIREBASE_API_KEY", process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
    authDomain: required("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
    projectId: required("NEXT_PUBLIC_FIREBASE_PROJECT_ID", process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
    appId: required("NEXT_PUBLIC_FIREBASE_APP_ID", process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
  };
  const app = getApps().length ? getApp() : initializeApp(config);
  return getAuth(app);
}

export const canonicalAuthEnabled =
  process.env.NEXT_PUBLIC_KDA_CANONICAL_AUTH_ENABLED === "true";
