import { beforeEach, describe, expect, it, vi } from "vitest";
const { config } = vi.hoisted(() => ({ config: { value: { enabled: true, popunder: "", directLink: "https://adsterra.com/", refreshIntervalSec: 30 } as Record<string, unknown> } }));
vi.mock("@/lib/firebase", () => ({ db: {}, ref: vi.fn(), get: vi.fn(async () => ({ val: () => config.value })), onValue: vi.fn(() => () => {}) }));
async function ads() { const mod = await import("@/lib/adsterraAds"); await mod.getAdsterraConfig(); return mod; }
beforeEach(() => {
  vi.resetModules(); localStorage.clear();
  delete window.__adsterraOpenOriginal; delete window.__adsterraOpenWrapped; delete window.__adsterraPremium; delete window.__adsterraPopFiredAt; delete window.__adsterraLastPopAt; delete window.__adsterraTagOpenAt; delete window.__adsterraPopunderMounted;
  window.__adsNoAdZone = 0; window.__adsterraPlayerScopeActive = false;
  config.value = { enabled: true, popunder: "", directLink: "https://adsterra.com/", refreshIntervalSec: 30 };
});
describe("restored Adsterra gestures", () => {
  it("does not count or consume the saved 30-second gap when a sponsor is blocked", async () => {
    window.open = vi.fn(() => null);
    const mod = await ads();
    expect(await mod.releaseAd()).toBe("none");
    expect(window.__adsterraTagOpenAt).toBeUndefined();
    expect(localStorage.getItem("rs_adsterra_last_fire_v3")).toBeNull();
  });
  it("does not mark a blocked provider window as a real popunder", async () => {
    window.open = vi.fn(() => null);
    const mod = await ads(); mod.enterAdsterraPlayerScope();
    window.open("https://adsterra.com/", "_blank");
    expect(window.__adsterraTagOpenAt).toBeUndefined();
    expect(localStorage.getItem("rs_adsterra_last_fire_v3")).toBeNull();
    mod.exitAdsterraPlayerScope();
  });
  it("opens the Smartlink immediately in the gesture and respects the saved gap", async () => {
    const tab = { opener: window, location: { replace: vi.fn() } };
    window.open = vi.fn(() => tab as unknown as Window);
    const mod = await ads();
    const result = mod.releaseAd();
    expect(window.open).toHaveBeenCalledTimes(1);
    expect(tab.opener).toBeNull();
    expect(await result).toBe("direct");
    expect(await mod.releaseAd()).toBe("none");
    expect(mod.getAdGapMs()).toBe(30_000);
  });
  it("never opens script markup as a Smartlink URL", async () => {
    config.value.directLink = '<script src="https://abscloud.org/1/b5747e03c73558e2e6a43ca61723472e"></script>';
    window.open = vi.fn(() => null);
    expect(await (await ads()).releaseAd()).toBe("none");
    expect(window.open).not.toHaveBeenCalled();
  });
  it("keeps Premium and Global Chat ad-free", async () => {
    window.open = vi.fn(() => null);
    const mod = await ads();
    window.__adsterraPremium = true;
    expect(await mod.releaseAd()).toBe("none");
    expect(await mod.firePopunderAd()).toBe(false);
    window.__adsterraPremium = false; window.__adsNoAdZone = 1;
    expect(await mod.releaseAd()).toBe("none");
    expect(window.open).not.toHaveBeenCalled();
  });
  it("preparing a URL popunder never opens it without a gesture", async () => {
    config.value.popunder = "https://adsterra.com/";
    window.open = vi.fn(() => null);
    const mod = await ads(); window.__adsterraPlayerScopeActive = true;
    await mod.preloadAdTags();
    expect(window.open).not.toHaveBeenCalled();
    mod.exitAdsterraPlayerScope();
  });
});
