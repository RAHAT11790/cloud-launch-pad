// APK mode "app-only" episodes: the website keeps working, but only a few
// opening episodes of each series stay free on the website; movies and the
// rest of each series open inside the Android app (share-link deep link).
import { isInstalledAppClient, type AppMode } from "@/lib/appMode";

export const APP_SCHEME = "rsanime03";

/** How many opening episodes of a series stay watchable on the website. */
export function freeWebsiteEpisodes(total: number): number {
  const n = Math.max(0, Math.floor(Number(total) || 0));
  if (n <= 4) return 0;
  return Math.max(1, Math.round(n * 0.2));
}

type SeasonLike = { episodes?: unknown[] };
type ItemLike = { type?: string; category?: string; seasons?: SeasonLike[] | null } | null | undefined;

const isMovie = (item: ItemLike) => !!item && item.type !== "webseries";

/** Position of an episode when the whole series is counted as one list. */
export function seriesPosition(seasons: SeasonLike[] | null | undefined, seasonIdx: number, epIdx: number): { position: number; total: number } {
  const list = Array.isArray(seasons) ? seasons : [];
  let before = 0;
  let total = 0;
  list.forEach((s, i) => {
    const len = Array.isArray(s?.episodes) ? s.episodes.length : 0;
    if (i < seasonIdx) before += len;
    total += len;
  });
  return { position: before + Math.max(0, epIdx), total };
}

/** True when this target must be watched in the app. Website mode never locks anything. */
export function isAppOnlyTarget(item: ItemLike, seasonIdx: number | undefined, epIdx: number | undefined, mode: AppMode, ua: string): boolean {
  if (mode !== "apk" || !item) return false;
  if (isInstalledAppClient(ua)) return false;
  if (isMovie(item)) return true;
  const { position, total } = seriesPosition(item.seasons, seasonIdx ?? 0, epIdx ?? 0);
  if (total === 0) return false; // episode list not loaded yet: never guess
  return position >= freeWebsiteEpisodes(total);
}

/** Deep-link query in the same shape as the site's watch/share links. */
export function appWatchQuery(seasonIdx?: number, epIdx?: number, episodeNumber?: number): string {
  const p = new URLSearchParams();
  if (seasonIdx !== undefined) p.set("s", String(seasonIdx + 1));
  if (epIdx !== undefined) p.set("e", String(epIdx + 1));
  if (episodeNumber !== undefined && Number.isFinite(episodeNumber)) p.set("ep", String(episodeNumber));
  const q = p.toString();
  return q ? `?${q}` : "";
}

export function appSchemeUrl(animeId: string, query: string): string {
  return `${APP_SCHEME}://watch/${encodeURIComponent(animeId)}${query}`;
}

/** Android Chrome intent: opens the app at the episode, or the fallback page when the app is missing. */
export function appIntentUrl(animeId: string, query: string, fallbackUrl: string): string {
  return `intent://watch/${encodeURIComponent(animeId)}${query}#Intent;scheme=${APP_SCHEME};S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`;
}

/**
 * Open the app at this episode. Returns false when no app handover is possible
 * on this device (not Android) — the caller then shows the app download page.
 */
export function openInApp(animeId: string, query: string, fallbackUrl: string, ua = navigator.userAgent): boolean {
  if (!/Android/i.test(ua)) return false;
  const inTelegram = /Telegram/i.test(ua) || !!(window as any).TelegramWebviewProxy;
  window.location.href = inTelegram ? appSchemeUrl(animeId, query) : appIntentUrl(animeId, query, fallbackUrl);
  return true;
}
