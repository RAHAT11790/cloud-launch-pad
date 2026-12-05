// Website / APK mode switch (Firebase `settings/appMode`).
// In APK mode every user-panel path is replaced by the `/app` download page;
// `/admin*` stays reachable, and the installed app itself is never redirected.
import { useEffect, useState } from "react";
import { fastValue } from "@/lib/fastValue";

export const APP_MODE_PATH = "settings/appMode";
export const APP_PAGE_PATH = "/app";

export type AppMode = "website" | "apk";
export type AppModeConfig = {
  mode: AppMode;
  downloadUrl: string;
  versionName: string;
  apkSizeLabel: string;
  headline: string;
  description: string;
  features: string;      // one per line
  screenshots: string;   // one image URL per line; empty = built-in screenshots
  telegramUrl: string;
  updatedAt?: number;
};

export const DEFAULT_APP_MODE: AppModeConfig = {
  mode: "website",
  downloadUrl: "",
  versionName: "",
  apkSizeLabel: "",
  headline: "RS ANIME03 is now an app",
  description: "Watch every anime series and movie in Hindi, faster and smoother, inside the official Android app.",
  features: "",
  screenshots: "",
  telegramUrl: "",
};

const CACHE_KEY = "rs_app_mode_v1";

export function normalizeAppMode(raw: unknown): AppModeConfig {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const s = (k: keyof AppModeConfig) => (typeof v[k] === "string" ? String(v[k]) : String(DEFAULT_APP_MODE[k] ?? ""));
  return {
    mode: v.mode === "apk" ? "apk" : "website",
    downloadUrl: s("downloadUrl").trim(),
    versionName: s("versionName"),
    apkSizeLabel: s("apkSizeLabel"),
    headline: s("headline") || DEFAULT_APP_MODE.headline,
    description: s("description") || DEFAULT_APP_MODE.description,
    features: s("features"),
    screenshots: s("screenshots"),
    telegramUrl: s("telegramUrl").trim(),
    updatedAt: Number(v.updatedAt) || undefined,
  };
}

export function readCachedAppMode(): AppModeConfig | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? normalizeAppMode(JSON.parse(raw)) : null;
  } catch { return null; }
}

function writeCache(cfg: AppModeConfig) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(cfg)); } catch { /* ignore */ }
}

/** The installed Android app opens the site inside its own WebView — never send it to the download page. */
export function isInstalledAppClient(ua: string): boolean {
  if (/RSAnime|rs-anime-app/i.test(ua)) return true;
  return /;\s*wv\)/.test(ua) && !/FBAN|FBAV|Instagram|Telegram|Line\//i.test(ua);
}

/** Admin pages and the download page itself are never redirected. */
export function appModeRedirects(pathname: string, mode: AppMode, ua: string): boolean {
  if (mode !== "apk") return false;
  if (/^\/admin(?:\/|$)/.test(pathname)) return false;
  if (pathname === APP_PAGE_PATH || pathname.startsWith(`${APP_PAGE_PATH}/`)) return false;
  return !isInstalledAppClient(ua);
}

export function splitLines(text: string): string[] {
  return String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
}

/** Live app-mode config. `ready` is true once a cached or live value is known. */
export function useAppMode(): { cfg: AppModeConfig; ready: boolean } {
  const [state, setState] = useState(() => {
    const cached = readCachedAppMode();
    return { cfg: cached || DEFAULT_APP_MODE, ready: !!cached };
  });
  useEffect(() => {
    const stop = fastValue(APP_MODE_PATH, (value) => {
      const cfg = normalizeAppMode(value);
      writeCache(cfg);
      setState({ cfg, ready: true });
    }, () => setState((s) => ({ ...s, ready: true })));
    // Never hold the site forever when Firebase can't be reached.
    const t = window.setTimeout(() => setState((s) => (s.ready ? s : { ...s, ready: true })), 4000);
    return () => { stop(); window.clearTimeout(t); };
  }, []);
  return state;
}
