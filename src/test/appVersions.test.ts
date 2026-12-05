import { describe, expect, it } from "vitest";
import { androidBuildCode, compareReleaseVersions, currentReleaseName, releaseVersion } from "@/lib/appVersions";

describe("APK release versions", () => {
  it("preserves the owner's 1.7.3 current version", () => expect(releaseVersion("1.7.3")).toBe("1.7.3"));
  it("accepts the owner's shorter 1.4 version", () => expect(releaseVersion("1.4")).toBe("1.4"));
  it("does not limit parts to two digits", () => expect(releaseVersion("1.123.456.789")).toBe("1.123.456.789"));
  it("orders dotted parts numerically", () => expect(compareReleaseVersions("1.10.0", "1.9.99")).toBe(1));
  it("rejects incomplete versions on save", () => expect(() => releaseVersion("1.7.")).toThrow());
  it("keeps the actual build code separate", () => {
    expect(androidBuildCode("18")).toBe(18);
    expect(() => androidBuildCode("1.7.3")).toThrow();
    expect(() => androidBuildCode("17.5")).toThrow();
  });
  it("never fabricates a release name from build 17", () => expect(currentReleaseName({ currentVersionCode: 17 })).toBe(""));
  it("preserves a saved dotted name", () => expect(currentReleaseName({ currentVersionCode: 17, currentVersionName: "1.7.3" })).toBe("1.7.3"));
});