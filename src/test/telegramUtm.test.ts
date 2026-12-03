import { describe, it, expect } from "vitest";
import { tagTelegramLink } from "@/lib/telegramUtm";

describe("Telegram post link tags", () => {
  it("tags our own site links with utm_source=telegram&utm_medium=social", () => {
    expect(tagTelegramLink("https://rsanime03.lovable.app/watch/abc?ep=3"))
      .toBe("https://rsanime03.lovable.app/watch/abc?ep=3&utm_source=telegram&utm_medium=social");
  });
  it("leaves channel, bot and sponsor links alone", () => {
    expect(tagTelegramLink("https://t.me/cartoonfunny03")).toBe("https://t.me/cartoonfunny03");
  });
  it("does not tag twice", () => {
    const once = tagTelegramLink("https://rsanime03.online/");
    expect(tagTelegramLink(once)).toBe(once);
  });
  it("keeps #anchors working", () => {
    expect(tagTelegramLink("https://rsanime03.lovable.app/#new-releases"))
      .toBe("https://rsanime03.lovable.app/?utm_source=telegram&utm_medium=social#new-releases");
  });
});
