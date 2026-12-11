// App push (Android FCM) — sent by the owner's Cloudflare notification worker.
// The worker URL and its key live ONLY in EGD Router row `app-push`
// (settings/functionOverrides/app-push = { customUrl, pushKey, enabled }).
// Empty or disabled row = no push, never a hard-coded fallback.
import { db, ref, get } from "@/lib/firebase";

export const APP_PUSH_SLUG = "app-push";

export interface AppPushConfig { url: string; key: string; enabled: boolean }

export function normalizeWorkerBase(raw: string): string {
  const t = String(raw || "").trim();
  if (!/^https?:\/\//i.test(t)) return "";
  try {
    const u = new URL(t);
    // Admins may paste a full endpoint (…/send-release?key=…); keep only the origin + base path.
    u.pathname = u.pathname.replace(/\/(send-release|run|health)\/?$/i, "");
    u.search = ""; u.hash = "";
    return u.toString().replace(/\/+$/, "");
  } catch { return ""; }
}

export function buildSendReleaseUrl(base: string, key: string, releaseId: string): string {
  return `${normalizeWorkerBase(base)}/send-release?key=${encodeURIComponent(key)}&id=${encodeURIComponent(releaseId)}`;
}

export async function readAppPushConfig(): Promise<AppPushConfig | null> {
  try {
    const v = (await get(ref(db, `settings/functionOverrides/${APP_PUSH_SLUG}`))).val() || {};
    const url = normalizeWorkerBase(v.customUrl || v.url || "");
    const key = String(v.pushKey || "").trim();
    if (!url || !key || v.enabled === false) return null;
    return { url, key, enabled: true };
  } catch { return null; }
}

export interface AppPushResult { releaseId: string; ok: boolean; status: number; detail: string }

/** Call AFTER the release is fully saved in Firebase — the worker reads it from there. */
export async function sendAppReleasePush(releaseIds: string[]): Promise<{ configured: boolean; results: AppPushResult[] }> {
  const cfg = await readAppPushConfig();
  if (!cfg) return { configured: false, results: [] };
  const results: AppPushResult[] = [];
  for (const id of releaseIds.filter(Boolean)) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20000);
      const r = await fetch(buildSendReleaseUrl(cfg.url, cfg.key, id), { method: "GET", cache: "no-store", signal: ctrl.signal });
      clearTimeout(timer);
      const text = await r.text();
      let data: any = {};
      try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 200) }; }
      const ok = r.ok && data?.ok !== false;
      results.push({ releaseId: id, ok, status: r.status, detail: String(data?.error || data?.message || data?.raw || (ok ? "sent" : `HTTP ${r.status}`)) });
    } catch (e: any) {
      results.push({ releaseId: id, ok: false, status: 0, detail: e?.name === "AbortError" ? "timeout" : (e?.message || "network error") });
    }
  }
  return { configured: true, results };
}
