import { describe, it, expect } from "vitest";
import { buildSendReleaseUrl, normalizeWorkerBase } from "@/lib/appPush";

describe("app push worker URL", () => {
  it("builds the send-release call with key and release id", () => {
    expect(buildSendReleaseUrl("https://notification-api.rahatsarker224.workers.dev", "rs-notification-api", "-P8YV"))
      .toBe("https://notification-api.rahatsarker224.workers.dev/send-release?key=rs-notification-api&id=-P8YV");
  });
  it("accepts a pasted full endpoint and keeps only the worker base", () => {
    expect(normalizeWorkerBase("https://notification-api.rahatsarker224.workers.dev/send-release?key=x&id=1"))
      .toBe("https://notification-api.rahatsarker224.workers.dev");
  });
  it("rejects a non-http value", () => {
    expect(normalizeWorkerBase("notification-api")).toBe("");
  });
});
