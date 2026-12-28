import { describe, it, expect } from "vitest";
import { pickAppAdFormat } from "@/lib/appAdsPick";

describe("pickAppAdFormat", () => {
  it("gives Popunder 70% and Smartlink 30% when both are set", () => {
    let pop = 0;
    for (let i = 0; i < 100; i++) if (pickAppAdFormat(i / 100, true, true) === "popunder") pop++;
    expect(pop).toBe(70);
    expect(pickAppAdFormat(0.69, true, true)).toBe("popunder");
    expect(pickAppAdFormat(0.7, true, true)).toBe("smartlink");
  });
  it("falls back to the other format when one is missing", () => {
    expect(pickAppAdFormat(0.1, false, true)).toBe("smartlink");
    expect(pickAppAdFormat(0.9, true, false)).toBe("popunder");
    expect(pickAppAdFormat(0.5, false, false)).toBe("none");
  });
});
