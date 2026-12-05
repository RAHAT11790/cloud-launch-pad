import { beforeEach, describe, expect, it, vi } from "vitest";
const store = vi.hoisted(() => ({ value: null as Record<string, unknown> | null }));
vi.mock("@/lib/firebase", () => ({
  db: {}, ref: (_db: unknown, path: string) => path,
  get: async () => ({ val: () => store.value }),
  set: async (_ref: unknown, data: Record<string, unknown>) => { store.value = data; },
  update: async (_ref: unknown, data: Record<string, unknown>) => { store.value = { ...store.value, ...data }; },
  onValue: vi.fn(),
}));
import { closeAppUpdate, publishAppUpdate, setCurrentVersion } from "@/lib/appUpdateAdmin";

describe("APK update writes", () => {
  beforeEach(() => { store.value = { currentVersionCode: 17, currentVersionName: "1.7.3", versionCode: 17, versionName: "1.7.3", active: true }; });
  it("saves 1.4 without converting it to 1 or inventing a build", async () => {
    await setCurrentVersion("1.4");
    expect(store.value?.currentVersionName).toBe("1.4");
    expect(store.value?.currentVersionCode).toBe(17);
  });
  it("keeps 1.7.3 and Android build 18 independent", async () => {
    await setCurrentVersion("1.7.3", "18");
    expect(store.value?.currentVersionName).toBe("1.7.3");
    expect(store.value?.currentVersionCode).toBe(18);
  });
  it("publishing retains the baseline so the APK can see the update", async () => {
    await publishAppUpdate({ versionCode: "18", versionName: "1.7.4", title: "Update", changelog: "", downloadUrl: "https://example.com/app.apk" });
    expect(store.value?.versionCode).toBe(18);
    expect(store.value?.versionName).toBe("1.7.4");
    expect(store.value?.currentVersionCode).toBe(17);
    expect(store.value?.currentVersionName).toBe("1.7.3");
  });
  it("rejects a fractional build instead of truncating", async () => {
    await expect(setCurrentVersion("1.7.3", "18.5")).rejects.toThrow();
    expect(store.value?.currentVersionCode).toBe(17);
  });
  it("close update matches the release label and published build", async () => {
    store.value = { ...store.value, versionCode: 18, versionName: "1.7.4" };
    await closeAppUpdate();
    expect(store.value?.currentVersionCode).toBe(18);
    expect(store.value?.currentVersionName).toBe("1.7.4");
  });
  it("rejects an older release even with a higher build code", async () => {
    await expect(publishAppUpdate({ versionCode: "18", versionName: "1.7.2", title: "Update", changelog: "", downloadUrl: "https://example.com/app.apk" })).rejects.toThrow("newer than 1.7.3");
    expect(store.value?.versionName).toBe("1.7.3");
  });
  it("rejects a reused Android build code", async () => {
    await expect(publishAppUpdate({ versionCode: "17", versionName: "1.7.4", title: "Update", changelog: "", downloadUrl: "https://example.com/app.apk" })).rejects.toThrow("higher");
    expect(store.value?.versionCode).toBe(17);
  });
});