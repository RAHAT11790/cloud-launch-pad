import { describe, expect, it } from "vitest";
import { appIntentUrl, freeWebsiteEpisodes, isAppOnlyTarget } from "@/lib/appOnlyLock";

const UA = "Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile Safari/537.36";
const series = (...lens: number[]) => ({ type: "webseries", seasons: lens.map((n) => ({ episodes: Array.from({ length: n }) })) });

describe("app-only episode lock", () => {
  it("locks every episode of a 3 or 4 episode series", () => {
    expect(freeWebsiteEpisodes(3)).toBe(0);
    expect(freeWebsiteEpisodes(4)).toBe(0);
  });
  it("keeps only episode 1 free in a 5 episode series", () => expect(freeWebsiteEpisodes(5)).toBe(1));
  it("keeps about 20% free for long series", () => {
    expect(freeWebsiteEpisodes(12)).toBe(2);
    expect(freeWebsiteEpisodes(100)).toBe(20);
  });
  it("locks episode 3 of 12 but not episode 2 in APK mode", () => {
    expect(isAppOnlyTarget(series(12), 0, 1, "apk", UA)).toBe(false);
    expect(isAppOnlyTarget(series(12), 0, 2, "apk", UA)).toBe(true);
  });
  it("counts seasons as one list", () => expect(isAppOnlyTarget(series(6, 6), 1, 0, "apk", UA)).toBe(true));
  it("locks every movie in APK mode", () => expect(isAppOnlyTarget({ type: "movie" }, 0, 0, "apk", UA)).toBe(true));
  it("locks nothing in website mode", () => {
    expect(isAppOnlyTarget({ type: "movie" }, 0, 0, "website", UA)).toBe(false);
    expect(isAppOnlyTarget(series(12), 0, 11, "website", UA)).toBe(false);
  });
  it("never locks inside the installed app", () => expect(isAppOnlyTarget({ type: "movie" }, 0, 0, "apk", `${UA} RSAnime`)).toBe(false));
  it("deep link opens the exact episode and falls back to the app page", () => {
    const u = appIntentUrl("abc", "?s=1&e=3", "https://x.app/app");
    expect(u).toBe("intent://watch/abc?s=1&e=3#Intent;scheme=rsanime03;S.browser_fallback_url=https%3A%2F%2Fx.app%2Fapp;end");
  });
});
