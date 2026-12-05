// RS ANIME03 — Version Update contract read by the installed Android app.
// Writes ONE node, settings/appUpdate:
//   { active, version, title, changelog, downloadUrl, imageUrl, force, publishedAt }
// The app compares its installed version with `version`: equal → nothing shows,
// different → mandatory update message. active:false stops the message for all.
import { db, ref, set, update, onValue } from "@/lib/firebase";
import { releaseVersion } from "@/lib/appVersions";

export const APP_UPDATE_PATH = "settings/appUpdate";

export type VersionUpdateDraft = {
  version: string;
  title?: string;
  changelog?: string;
  downloadUrl?: string;
  imageUrl?: string;
  force?: boolean;
};

export async function publishVersionUpdate(draft: VersionUpdateDraft): Promise<void> {
  const version = releaseVersion(draft.version);
  const downloadUrl = String(draft.downloadUrl || "").trim();
  if (downloadUrl && !/^https?:\/\//i.test(downloadUrl)) throw new Error("APK link must start with http:// or https://");
  await set(ref(db, APP_UPDATE_PATH), {
    active: true,
    version,
    title: String(draft.title || "").trim() || "New update available",
    changelog: String(draft.changelog || ""),
    downloadUrl,
    imageUrl: String(draft.imageUrl || "").trim(),
    force: draft.force !== false,
    publishedAt: Date.now(),
  });
}

export async function closeVersionUpdate(): Promise<void> {
  await update(ref(db, APP_UPDATE_PATH), { active: false });
}

export function subscribeToVersionUpdate(onChange: (value: Record<string, unknown> | null) => void): () => void {
  return onValue(ref(db, APP_UPDATE_PATH),
    snap => onChange((snap.val() as Record<string, unknown> | null) ?? null),
    () => onChange(null));
}
