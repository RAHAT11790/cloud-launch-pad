// ============================================
// VAST video ads (Adcash pre-roll) — a small IAB VAST 2/3/4 client.
// Follows Wrapper chains, merges their tracking, picks a progressive
// MP4/WebM file the phone can play, and fires the standard pixels.
// No Google IMA: it is heavy and blocked by most filter lists, and the
// player is a custom one (MKV/MSE), not video.js.
// ============================================

export type VastEvent =
  | "creativeView" | "start" | "firstQuartile" | "midpoint" | "thirdQuartile"
  | "complete" | "skip" | "mute" | "unmute" | "pause" | "resume" | "close" | "closeLinear";

export type VastAd = {
  mediaUrl: string;
  mediaType: string;
  /** Seconds from <Duration>; 0 when missing. */
  duration: number;
  /** Seconds after which Skip is allowed (VAST skipoffset); null = not skippable. */
  skipOffset: number | null;
  clickThrough: string;
  clickTracking: string[];
  impressions: string[];
  errors: string[];
  tracking: Partial<Record<VastEvent, string[]>>;
};

type Partial0 = Omit<VastAd, "mediaUrl" | "mediaType" | "duration" | "skipOffset" | "clickThrough">;

const MAX_WRAPPERS = 5;
const PLAYABLE = /^video\/(mp4|webm)$/i;

const txt = (el: Element | null | undefined) => (el?.textContent || "").trim();
const kids = (root: Element | Document, tag: string) => Array.from(root.getElementsByTagName(tag));

/** "HH:MM:SS(.mmm)" → seconds. */
export function parseVastTime(v: string | null | undefined): number {
  const m = String(v || "").trim().match(/^(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

/** skipoffset is either a time or a percentage of the duration. */
export function parseSkipOffset(v: string | null | undefined, duration: number): number | null {
  const s = String(v || "").trim();
  if (!s) return null;
  const pct = s.match(/^(\d+(?:\.\d+)?)%$/);
  if (pct) return duration > 0 ? (Number(pct[1]) / 100) * duration : null;
  const t = parseVastTime(s);
  return t > 0 || /^0+:0+:0+/.test(s) ? t : null;
}

/** Picks the best progressive file for a phone: ~480–720p, MP4 before WebM. */
export function pickMediaFile(files: { url: string; type: string; width: number; height: number; delivery: string; apiFramework: string }[]) {
  const ok = files.filter((f) => f.url && PLAYABLE.test(f.type) && !/vpaid/i.test(f.apiFramework) && !/streaming/i.test(f.delivery));
  if (!ok.length) return null;
  const score = (f: (typeof ok)[number]) => {
    const h = f.height || 480;
    const dist = h > 720 ? (h - 720) * 2 : h < 360 ? (360 - h) * 3 : Math.abs(h - 576) / 4;
    return dist + (/mp4/i.test(f.type) ? 0 : 50);
  };
  return [...ok].sort((a, b) => score(a) - score(b))[0];
}

type Parsed =
  | { kind: "inline"; ad: VastAd }
  | { kind: "wrapper"; next: string; partial: Partial0 }
  | { kind: "empty"; errors: string[] };

function collect(adEl: Element): Partial0 {
  const tracking: Partial0["tracking"] = {};
  kids(adEl, "Tracking").forEach((t) => {
    const ev = (t.getAttribute("event") || "") as VastEvent;
    const url = txt(t);
    if (ev && url) (tracking[ev] ||= []).push(url);
  });
  return {
    impressions: kids(adEl, "Impression").map(txt).filter(Boolean),
    errors: kids(adEl, "Error").map(txt).filter(Boolean),
    clickTracking: kids(adEl, "ClickTracking").map(txt).filter(Boolean),
    tracking,
  };
}

/** Parses one VAST document (the first Ad that has a playable linear creative). */
export function parseVast(xml: string): Parsed {
  let doc: Document;
  try { doc = new DOMParser().parseFromString(xml, "text/xml"); } catch { return { kind: "empty", errors: [] }; }
  if (!doc || doc.getElementsByTagName("parsererror").length) return { kind: "empty", errors: [] };
  const rootErrors = Array.from(doc.documentElement?.children || []).filter((e) => e.tagName === "Error").map(txt).filter(Boolean);
  const ads = kids(doc, "Ad");
  for (const ad of ads) {
    const wrapper = ad.getElementsByTagName("Wrapper")[0];
    if (wrapper) {
      const next = txt(wrapper.getElementsByTagName("VASTAdTagURI")[0]);
      if (next) return { kind: "wrapper", next, partial: collect(wrapper) };
      continue;
    }
    const inline = ad.getElementsByTagName("InLine")[0];
    if (!inline) continue;
    const linear = inline.getElementsByTagName("Linear")[0];
    if (!linear) continue;
    const files = kids(linear, "MediaFile").map((m) => ({
      url: txt(m),
      type: m.getAttribute("type") || "",
      width: Number(m.getAttribute("width")) || 0,
      height: Number(m.getAttribute("height")) || 0,
      delivery: m.getAttribute("delivery") || "progressive",
      apiFramework: m.getAttribute("apiFramework") || "",
    }));
    const file = pickMediaFile(files);
    if (!file) continue;
    const duration = parseVastTime(txt(linear.getElementsByTagName("Duration")[0]));
    const base = collect(inline);
    return {
      kind: "inline",
      ad: {
        ...base,
        mediaUrl: file.url,
        mediaType: file.type,
        duration,
        skipOffset: parseSkipOffset(linear.getAttribute("skipoffset"), duration),
        clickThrough: txt(linear.getElementsByTagName("ClickThrough")[0]),
      },
    };
  }
  return { kind: "empty", errors: rootErrors };
}

function mergeInto(ad: VastAd, extra: Partial0[]): VastAd {
  const out: VastAd = { ...ad, impressions: [...ad.impressions], errors: [...ad.errors], clickTracking: [...ad.clickTracking], tracking: { ...ad.tracking } };
  for (const p of extra) {
    out.impressions.push(...p.impressions);
    out.errors.push(...p.errors);
    out.clickTracking.push(...p.clickTracking);
    for (const [k, v] of Object.entries(p.tracking) as [VastEvent, string[]][]) out.tracking[k] = [...(out.tracking[k] || []), ...v];
  }
  return out;
}

/** Fills the common VAST macros. */
export function fillMacros(url: string, extra: Record<string, string | number> = {}): string {
  const map: Record<string, string> = {
    CACHEBUSTING: String(Math.floor(Math.random() * 1e8)).padStart(8, "0"),
    TIMESTAMP: new Date().toISOString(),
    ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, String(v)])),
  };
  return url.replace(/\[([A-Z_]+)\]|%%([A-Z_]+)%%/g, (all, a, b) => {
    const k = a || b;
    return k in map ? encodeURIComponent(map[k]) : all;
  });
}

/** Fire-and-forget tracking pixels. */
export function ping(urls: string[] | undefined, extra?: Record<string, string | number>) {
  if (!urls?.length || typeof Image === "undefined") return;
  for (const u of urls) {
    if (!/^https?:\/\//i.test(u)) continue;
    try { const img = new Image(); img.referrerPolicy = "no-referrer-when-downgrade"; img.src = fillMacros(u, extra); } catch { /* ignore */ }
  }
}

async function fetchText(url: string, timeoutMs: number): Promise<string> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    // credentials: the ad server sets frequency-cap cookies and allows them for our origin.
    const r = await fetch(fillMacros(url), { credentials: "include", signal: ctrl.signal, cache: "no-store" });
    if (!r.ok) throw new Error(`VAST HTTP ${r.status}`);
    return await r.text();
  } finally {
    clearTimeout(t);
  }
}

/**
 * Loads a playable ad from a VAST tag, following wrappers.
 * Resolves null when there is no fill (empty <VAST/>), nothing playable, or timeout.
 */
export async function loadVastAd(tagUrl: string, opts: { timeoutMs?: number; fetcher?: (url: string, timeoutMs: number) => Promise<string> } = {}): Promise<VastAd | null> {
  const deadline = Date.now() + (opts.timeoutMs ?? 6000);
  const get = opts.fetcher || fetchText;
  const chain: Partial0[] = [];
  let url = tagUrl;
  for (let depth = 0; depth <= MAX_WRAPPERS; depth++) {
    const left = deadline - Date.now();
    if (left <= 200) break;
    let xml: string;
    try { xml = await get(url, left); } catch { ping(chain.flatMap((c) => c.errors), { ERRORCODE: 301 }); return null; }
    const res = parseVast(xml);
    if (res.kind === "inline") return mergeInto(res.ad, chain);
    if (res.kind === "wrapper") { chain.push(res.partial); url = res.next; continue; }
    // No ad: tell the wrappers (303 = no ads after wrapper).
    if (chain.length) ping(chain.flatMap((c) => c.errors), { ERRORCODE: 303 });
    return null;
  }
  ping(chain.flatMap((c) => c.errors), { ERRORCODE: 302 });
  return null;
}

// ---- Pacing: one pre-roll per episode open, with an admin minimum gap ----
const LAST_KEY = "rs_preroll_last_v1";
export function prerollAllowed(gapMin: number, now = Date.now()): boolean {
  try {
    const last = Number(localStorage.getItem(LAST_KEY)) || 0;
    return now - last >= Math.max(0, gapMin) * 60_000;
  } catch { return true; }
}
export function notePrerollShown(now = Date.now()) {
  try { localStorage.setItem(LAST_KEY, String(now)); } catch { /* ignore */ }
}
