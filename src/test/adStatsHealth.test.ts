import { describe, expect, it } from "vitest";
import { completedDayDrop } from "@/lib/adStatsHealth";
import { MAIN_PAGES } from "@/lib/mainNavigation";

describe("completed-day ad diagnostics", () => {
  it("does not treat today's 251 partial impressions as a collapse from yesterday's 1316", () => {
    expect(completedDayDrop([{ date: "2026-12-03", impression: 1316 }, { date: "2026-12-04", impression: 251 }], "2026-12-04")).toBeNull();
  });
  it("retains a real greater-than-half drop between finished adjacent days", () => {
    expect(completedDayDrop([{ date: "2026-12-02", impression: 1316 }, { date: "2026-12-03", impression: 251 }], "2026-12-04")?.last.impression).toBe(251);
  });
  it("does not compare non-adjacent reporting dates", () => {
    expect(completedDayDrop([{ date: "2026-12-01", impression: 1316 }, { date: "2026-12-03", impression: 251 }], "2026-12-04")).toBeNull();
  });
});
describe("series and movie navigation", () => {
  it("permanently excludes the discontinued TV page", () => {
    expect(MAIN_PAGES).toEqual(["home", "series", "movies", "chat"]);
  });
});
