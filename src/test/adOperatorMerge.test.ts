import { describe, it, expect, vi } from "vitest";
vi.mock("@/lib/firebase", () => ({ db: {}, ref: vi.fn(), get: vi.fn(), onValue: vi.fn() }));
import { mergeAdNetworks, nextDirectLink } from "@/lib/adsterraAds";

describe("AdOperator merge (player only)", () => {
  it("fills empty Adsterra slots with AdOperator", () => {
    const c = mergeAdNetworks({ popunder: "", directLink: "" }, { popunder: "<script></script>", smartlink: "https://op.example/x" });
    expect(c.popunder).toBe("<script></script>");
    expect(c.directLink).toBe("https://op.example/x");
  });
  it("Adsterra popunder wins when both are set", () => {
    const c = mergeAdNetworks({ popunder: "A" }, { popunder: "B" });
    expect(c.popunder).toBe("A");
  });
  it("alternates the two direct links", () => {
    const c = mergeAdNetworks({ directLink: "https://a" }, { smartlink: "https://b" });
    const seen = [nextDirectLink(c), nextDirectLink(c), nextDirectLink(c), nextDirectLink(c)];
    expect(new Set(seen)).toEqual(new Set(["https://a", "https://b"]));
  });
  it("disabled AdOperator adds nothing", () => {
    const c = mergeAdNetworks({}, { enabled: false, smartlink: "https://b", popunder: "B" });
    expect(c.directLink).toBe("");
    expect(c.popunder).toBe("");
  });
});
