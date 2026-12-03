import { describe, it, expect, vi } from "vitest";
vi.mock("@/lib/firebase", () => ({ db: {}, ref: vi.fn(), get: vi.fn(), onValue: vi.fn() }));
import { mergeAdNetworks, normalizeAdcash, extractVastTagUrl, DEFAULT_ADCASH_VIDEO_TAG } from "@/lib/adsterraAds";
import { loadVastAd, parseSkipOffset, prerollAllowed, notePrerollShown } from "@/lib/vastAd";

const inline = `<?xml version="1.0"?><VAST version="4.0"><Ad id="1"><InLine>
<Impression><![CDATA[https://t.example/imp]]></Impression><Error><![CDATA[https://t.example/err?c=[ERRORCODE]]]></Error>
<Creatives><Creative><Linear skipoffset="00:00:05"><Duration>00:00:20</Duration>
<TrackingEvents><Tracking event="start"><![CDATA[https://t.example/start]]></Tracking><Tracking event="complete"><![CDATA[https://t.example/done]]></Tracking></TrackingEvents>
<VideoClicks><ClickThrough><![CDATA[https://adv.example/]]></ClickThrough><ClickTracking><![CDATA[https://t.example/click]]></ClickTracking></VideoClicks>
<MediaFiles>
<MediaFile delivery="progressive" type="video/mp4" width="1920" height="1080"><![CDATA[https://cdn.example/1080.mp4]]></MediaFile>
<MediaFile delivery="progressive" type="video/mp4" width="854" height="480"><![CDATA[https://cdn.example/480.mp4]]></MediaFile>
<MediaFile apiFramework="VPAID" type="application/javascript"><![CDATA[https://cdn.example/vpaid.js]]></MediaFile>
</MediaFiles></Linear></Creative></Creatives></InLine></Ad></VAST>`;
const wrapper = `<VAST version="3.0"><Ad><Wrapper><VASTAdTagURI><![CDATA[https://next.example/vast]]></VASTAdTagURI>
<Impression><![CDATA[https://w.example/imp]]></Impression></Wrapper></Ad></VAST>`;
const empty = `<?xml version="1.0" encoding="UTF-8"?><VAST version="4.0"></VAST>`;

describe("Adcash video ad (pre-roll)", () => {
  it("uses the owner's Adcash tag when nothing is saved yet", () => {
    expect(normalizeAdcash(null).videoTag).toBe("https://youradexchange.com/video/select.php?r=12517538");
    expect(DEFAULT_ADCASH_VIDEO_TAG).toBe("https://youradexchange.com/video/select.php?r=12517538");
  });
  it("a saved empty box turns the video ad off", () => {
    expect(normalizeAdcash({ videoTag: "" }).videoTag).toBe("");
  });
  it("pasting the whole videojs.ima script keeps only the link", () => {
    const pasted = `<script>const player = videojs("my-video"); player.ima({ adTagUrl: "https://youradexchange.com/video/select.php?r=12517538", });</script>`;
    expect(extractVastTagUrl(pasted)).toBe("https://youradexchange.com/video/select.php?r=12517538");
  });
  it("follows a wrapper and picks the 480p MP4, merging impressions", async () => {
    const fetcher = vi.fn(async (u: string) => (u.includes("next.example") ? inline : wrapper));
    const ad = await loadVastAd("https://tag.example/vast", { fetcher });
    expect(ad?.mediaUrl).toBe("https://cdn.example/480.mp4");
    expect(ad?.skipOffset).toBe(5);
    expect(ad?.duration).toBe(20);
    expect(ad?.clickThrough).toBe("https://adv.example/");
    expect(ad?.impressions).toEqual(["https://t.example/imp", "https://w.example/imp"]);
  });
  it("an empty VAST (no fill) shows no ad", async () => {
    expect(await loadVastAd("https://tag.example/vast", { fetcher: async () => empty })).toBeNull();
  });
  it("percentage skip offsets use the ad length", () => {
    expect(parseSkipOffset("25%", 20)).toBe(5);
    expect(parseSkipOffset("", 20)).toBeNull();
  });
  it("respects the admin minimum gap between video ads", () => {
    const now = 1_000_000_000;
    notePrerollShown(now);
    expect(prerollAllowed(2, now + 60_000)).toBe(false);
    expect(prerollAllowed(2, now + 120_000)).toBe(true);
    expect(prerollAllowed(0, now)).toBe(true);
  });
  it("Adcash popunder fills only an empty Adsterra popunder slot", () => {
    expect(mergeAdNetworks({ popunder: "" }, { popunder: "<script>aclib.runPop({zoneId:'x'})</script>" }).popunder).toContain("runPop");
    expect(mergeAdNetworks({ popunder: "A" }, { popunder: "B" }).popunder).toBe("A");
    expect(mergeAdNetworks({}, { enabled: false, popunder: "B" }).popunder).toBe("");
  });
});

describe("Video ad rule: one before every episode", () => {
  it("with nothing saved, the gap is 0 so every episode change gets its own pre-roll", () => {
    expect(normalizeAdcash(null).videoGapMin).toBe(0);
  });
});
