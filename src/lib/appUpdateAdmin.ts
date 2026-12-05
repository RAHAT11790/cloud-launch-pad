// =====================================================================
// RS ANIME 03 — App Update helper (drop-in for the admin panel)
// ---------------------------------------------------------------------
// Everything an admin needs to publish, update and close an in-app update.
// It writes ONE Firebase Realtime Database node:
//
//   settings/appUpdate = {
//     active:              true|false   // master switch for the dialog
//     versionCode:         number       // the NEW build's versionCode (must match base/apktool.yml)
//     versionName:         "1.7.5"      // the NEW build's versionName (shown to users)
//     currentVersionCode:  number       // the version the admin keeps as "live"
//     title:               "New update available"
//     changelog:           "• fixed…\n• added…"
//     downloadUrl:         "https://…/RS-ANIME-03-1.7.5.apk"
//     sha256:              "…"          // optional integrity check
//     apkSize:             16000000     // optional, bytes
//     force:               true         // keep true: the update is mandatory
//     publishedAt:         1730000000000
//   }
//
// The app compares the USER'S installed versionCode with `versionCode`:
//   • versionCode  > installed AND > currentVersionCode → the update popup shows.
//   • equal (already updated)                            → nothing shows.
//   • admin raises currentVersionCode to `versionCode`   → the popup closes.
//
// This file is safe to paste into the Lovable project as
// `src/lib/appUpdateAdmin.ts`. It uses the SAME firebase module the site uses.
// =====================================================================

import { db, ref, set, update, onValue } from "@/lib/firebase";

export const APP_UPDATE_PATH = "settings/appUpdate";

export type AppUpdateDraft = {
  /** The NEW build's versionCode — EXACTLY the number in base/apktool.yml. */
  versionCode: number;
  /** The NEW build's versionName, e.g. "1.7.5". */
  versionName: string;
  /** Dialog heading, e.g. "New update available". */
  title: string;
  /** What changed. New lines are preserved in the dialog. */
  changelog: string;
  /** Direct .apk download URL. */
  downloadUrl: string;
  /** Optional SHA-256 of the APK (recommended). */
  sha256?: string;
  /** Optional APK size in bytes. */
  apkSize?: number;
  /** Optional poster/image URL shown at the top of the dialog. */
  imageUrl?: string;
  /** Mandatory updates are the default (no Later button). */
  force?: boolean;
};

const now = () => Date.now();

/**
 * Publish a new update. Instantly reaches every installed app (Firebase live
 * listener) and the app shows the update dialog to anyone whose build is older.
 */
export async function publishAppUpdate(draft: AppUpdateDraft): Promise<void> {
  const versionCode = Math.trunc(Number(draft.versionCode) || 0);
  if (versionCode <= 0) throw new Error("Enter the new APK versionCode (a positive number).");
  if (!/^https?:\/\//i.test(String(draft.downloadUrl || ""))) {
    throw new Error("The download URL must start with http:// or https://");
  }
  await set(ref(db, APP_UPDATE_PATH), {
    active: true,
    versionCode,
    versionName: String(draft.versionName || versionCode),
    // Baseline matches the published build until the admin raises it.
    currentVersionCode: versionCode,
    title: String(draft.title || "New update available"),
    changelog: String(draft.changelog || ""),
    downloadUrl: String(draft.downloadUrl),
    sha256: String(draft.sha256 || ""),
    apkSize: Math.max(0, Math.trunc(Number(draft.apkSize) || 0)),
    imageUrl: String(draft.imageUrl || ""),
    force: draft.force !== false,
    publishedAt: now(),
  });
}

/**
 * Set the "current / live version" baseline. Raise it to the published
 * versionCode to CLOSE the update (e.g. a broken release) — older builds then
 * stop seeing the popup.
 */
export async function setCurrentVersion(versionCode: number): Promise<void> {
  const code = Math.trunc(Number(versionCode) || 0);
  if (code <= 0) throw new Error("Enter a positive version number.");
  await update(ref(db, APP_UPDATE_PATH), { currentVersionCode: code, active: true });
}

/** Close the current update without deleting it (baseline = published version). */
export async function closeAppUpdate(): Promise<void> {
  const snap = await new Promise<number>((resolve) => {
    const off = onValue(ref(db, APP_UPDATE_PATH), (s) => {
      const v = s.val() || {};
      resolve(Math.trunc(Number(v.versionCode) || 0));
      off();
    }, () => { resolve(0); off(); });
  });
  if (snap > 0) await setCurrentVersion(snap);
}

/** Turn the whole update system off. */
export async function disableAppUpdate(): Promise<void> {
  await update(ref(db, APP_UPDATE_PATH), { active: false });
}

/** Live read for an admin preview card. */
export function subscribeToAppUpdate(
  onChange: (value: Record<string, unknown> | null) => void,
): () => void {
  return onValue(
    ref(db, APP_UPDATE_PATH),
    (snap) => onChange((snap.val() as Record<string, unknown> | null) ?? null),
    () => onChange(null),
  );
}

