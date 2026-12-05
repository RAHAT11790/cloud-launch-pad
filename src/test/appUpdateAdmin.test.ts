import { beforeEach, describe, expect, it, vi } from "vitest";
const store = vi.hoisted(() => ({ value: null as Record<string, unknown> | null }));
vi.mock("@/lib/firebase", () => ({
  db: {}, ref: (_db: unknown, path: string) => path,
  set: async (_r: unknown, d: Record<string, unknown>) => { store.value = d; },
  update: async (_r: unknown, d: Record<string, unknown>) => { store.value = { ...store.value, ...d }; },
  onValue: vi.fn(),
}));
import { closeVersionUpdate, publishVersionUpdate } from "@/lib/appUpdateAdmin";

describe("Version update writes", () => {
  beforeEach(() => { store.value = null; });
  it("sends only the dotted version, no build code", async () => {
    await publishVersionUpdate({ version: "1.7.5", changelog: "• fix" });
    expect(store.value?.version).toBe("1.7.5");
    expect(store.value?.active).toBe(true);
    expect(store.value?.title).toBe("New update available");
    expect(Object.keys(store.value!).some(k => /code/i.test(k))).toBe(false);
  });
  it("works with an empty APK link", async () => {
    await publishVersionUpdate({ version: "1.4", downloadUrl: "" });
    expect(store.value?.downloadUrl).toBe("");
  });
  it("rejects a non-dotted version", async () => {
    await expect(publishVersionUpdate({ version: "abc" })).rejects.toThrow();
  });
  it("stop sets active false", async () => {
    await publishVersionUpdate({ version: "1.7.5" });
    await closeVersionUpdate();
    expect(store.value?.active).toBe(false);
  });
});
