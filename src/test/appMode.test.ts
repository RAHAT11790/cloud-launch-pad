import { describe, expect, it } from "vitest";
import { appModeRedirects, isInstalledAppClient, normalizeAppMode } from "@/lib/appMode";
import { browserGateApplies } from "@/lib/browserEligibility";

const chrome = "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const appWebView = "Mozilla/5.0 (Linux; Android 13; Pixel 7; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36";
const telegram = appWebView + " Telegram-Android/11.0";

describe("Website / APK mode", () => {
  it("website mode never redirects", () => {
    expect(appModeRedirects("/", "website", chrome)).toBe(false);
    expect(appModeRedirects("/series", "website", chrome)).toBe(false);
  });
  it("APK mode sends every user-panel page to the app page", () => {
    for (const p of ["/", "/series", "/movies", "/chat", "/profile", "/download", "/premium-buy", "/watch/abc"]) {
      expect(appModeRedirects(p, "apk", chrome)).toBe(true);
    }
  });
  it("APK mode keeps the admin panel and the app page itself open", () => {
    expect(appModeRedirects("/admin", "apk", chrome)).toBe(false);
    expect(appModeRedirects("/admin/apk-mode", "apk", chrome)).toBe(false);
    expect(appModeRedirects("/app", "apk", chrome)).toBe(false);
  });
  it("the installed app is never redirected, but Telegram's in-app browser is", () => {
    expect(isInstalledAppClient(appWebView)).toBe(true);
    expect(appModeRedirects("/", "apk", appWebView)).toBe(false);
    expect(appModeRedirects("/", "apk", telegram)).toBe(true);
  });
  it("a missing or unknown switch means website mode", () => {
    expect(normalizeAppMode(null).mode).toBe("website");
    expect(normalizeAppMode({ mode: "x" }).mode).toBe("website");
    expect(normalizeAppMode({ mode: "apk" }).mode).toBe("apk");
  });
  it("the app download page opens in any browser", () => {
    expect(browserGateApplies("/app")).toBe(false);
    expect(browserGateApplies("/")).toBe(true);
  });
});
