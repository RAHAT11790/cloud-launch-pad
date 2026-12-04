// ============================================
// Adsterra Ads — real-script injection (player-scoped).
//
// Why this rewrite:
//   The previous sandboxed-iframe + srcdoc strategy never let Adsterra's
//   invoke.js execute in a useful context (most snippets attach DOM nodes
//   to the host document, set cookies, or read URL params — none of which
//   work in a fully sandboxed iframe). On top of that the bottom-fixed
//   social-bar iframe (z-index 2147483600, height 92px) sat above the
//   episode list and intercepted taps on the lower episode rows.
//
// New strategy:
//   • Parse the admin-saved <script> snippet, recreate real <script>
//     elements, and append them to a normal <div> inside <body>.
//   • Player clicks inject the configured One-Click Popunder at most once per
//     minute. The lock is persisted so focus/return/reload cannot bypass it.
//   • A MutationObserver tracks every node Adsterra adds to <body> while
//     the player is open, so when the player closes we can rip every
//     ad-injected node out (kills leftover social bars, popunder hooks).
//   • Live config subscription: changes to settings/adsterra in Firebase
//     are picked up immediately and re-mounted.
//   • The app never closes an opened sponsor tab or tears down a live cycle.
// ============================================
import { db, ref, get, onValue } from "@/lib/firebase";

declare global {
  interface Window {
    __adsterraPlayerScopeActive?: boolean;
    __adsterraPremium?: boolean;
    __adsterraContainer?: HTMLDivElement | null;
    __adsterraTrackedNodes?: Set<Node>;
    __adsterraObserver?: MutationObserver | null;
    __adsterraRefreshTimer?: number;
    __adsterraConfigUnsub?: (() => void) | null;
    __adsterraLastConfigJson?: string;
    __adsterraActiveConfig?: AdsterraConfig | null;
    __adsterraCycleId?: number;
    __adsterraCloseButton?: HTMLButtonElement | null;
    __adsterraLastLoadAt?: number;
    __adsterraMountPromise?: Promise<void> | null;
    __adsterraLastPopAt?: number;
    __adsterraOpenWrapped?: boolean;
    __adsterraOpenOriginal?: Window["open"];
    __adsterraPopunderMounted?: boolean;
    __adsterraScriptOk?: boolean;
    __adsterraPopFiredAt?: number;
    __adsterraCycleCount?: number;
    __adsterraTagOpenAt?: number;
    __adsterraTagAskedAt?: number;
    __adsterraLeaveHooked?: boolean;
    __adsNoAdZone?: number;
  }
}

export type AdsterraConfig = {
  enabled: boolean;
  popunder: string;
  directLink: string;
  streamLink: string;
  pushNotification: string;
  refreshIntervalSec: number; // legacy only; player no longer uses cooldown timers
};

const DEFAULT: AdsterraConfig = {
  enabled: true,
  popunder: "",
  directLink: "",
  streamLink: "",
  pushNotification: "",
  refreshIntervalSec: 50,
};

const AD_FIRE_LOCK_KEY = "rs_adsterra_last_fire_v3";
const AD_GAP_KEY = "rs_adsterra_gap_sec";
const AD_FIRE_MIN_GAP_MS = 60_000;

/** Admin-controlled cool-down (seconds) between two player ads. */
export function getAdGapMs(): number {
  try {
    const v = Number(localStorage.getItem(AD_GAP_KEY));
    if (Number.isFinite(v) && v >= 10) return Math.min(v, 3600) * 1000;
  } catch {}
  return AD_FIRE_MIN_GAP_MS;
}
function rememberAdGap(sec: number) {
  try { if (Number.isFinite(sec) && sec >= 10) localStorage.setItem(AD_GAP_KEY, String(Math.min(sec, 3600))); } catch {}
}

// ---- Pop-under tag cap detection ------------------------------------------
// Adsterra's pop-under tag has its own per-user frequency cap: after a few
// pops it silently stops opening anything. We used to count those silent
// clicks as "shown", so the player stopped showing ads after ~10 minutes
// for the rest of a 2–3 hour session. Now every delegated click is checked:
// if the tag did not really open a tab, it is marked capped and the Direct
// Link (which has no cap) takes over until the tag is retried.
const TAG_CAP_KEY = "rs_adsterra_tag_capped_until_v1";
export const TAG_RETRY_MS = 20 * 60_000;
/** How long after a delegated click we wait to see the tag open a tab. */
export const TAG_VERIFY_MS = 1500;

export function tagCappedUntil(): number {
  try { return Number(localStorage.getItem(TAG_CAP_KEY)) || 0; } catch { return 0; }
}
export function markTagCapped(now = Date.now()) {
  try { localStorage.setItem(TAG_CAP_KEY, String(now + TAG_RETRY_MS)); } catch {}
}
function clearTagCap() {
  try { localStorage.removeItem(TAG_CAP_KEY); } catch {}
}
function noteRealOpen() {
  if (typeof window === "undefined") return;
  const now = Date.now();
  window.__adsterraTagOpenAt = now;
  window.__adsterraPopFiredAt = now;
}
/** Did a real sponsor tab open since `askedAt`? */
export function tagOpenedSince(askedAt: number): boolean {
  if (typeof window === "undefined") return false;
  return (window.__adsterraTagOpenAt || 0) >= askedAt;
}
// Some tags open the sponsor tab through their own iframe's window.open,
// which our wrapper can't see. The page losing focus right after a
// delegated click is the same proof that a tab opened.
function hookPageLeave() {
  if (typeof window === "undefined" || window.__adsterraLeaveHooked) return;
  window.__adsterraLeaveHooked = true;
  const onLeave = () => {
    const asked = window.__adsterraTagAskedAt || 0;
    if (asked && Date.now() - asked < TAG_VERIFY_MS) {
      window.__adsterraTagOpenAt = Date.now();
      clearTagCap();
    }
  };
  window.addEventListener("blur", onLeave);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") onLeave(); });
}

function reserveAdFire(): boolean {
  if (typeof window === "undefined") return false;
  const now = Date.now();
  try {
    const last = Number(localStorage.getItem(AD_FIRE_LOCK_KEY)) || 0;
    if (now - last < getAdGapMs()) return false;
    // Reserve before loading any remote script. This makes rapid touch/click,
    // focus return, duplicate React handlers, and reloads share one hard lock.
    localStorage.setItem(AD_FIRE_LOCK_KEY, String(now));
  } catch {
    const last = window.__adsterraLastPopAt || 0;
    if (now - last < getAdGapMs()) return false;
  }
  window.__adsterraLastPopAt = now;
  return true;
}

let cached: AdsterraConfig | null = null;
let cachedPromise: Promise<AdsterraConfig> | null = null;

function normalize(v: any): AdsterraConfig {
  const n = Number(v?.refreshIntervalSec);
  return {
    enabled: v?.enabled !== false,
    popunder: typeof v?.popunder === "string" ? v.popunder : "",
    directLink: typeof v?.directLink === "string" ? v.directLink : "",
    streamLink: typeof v?.streamLink === "string" ? v.streamLink : "",
    pushNotification: typeof v?.pushNotification === "string" ? v.pushNotification : "",
    refreshIntervalSec: Number.isFinite(n) && n >= 0 ? Math.min(n, 3600) : 50,
  };
}

function noteConfigGap(cfg: AdsterraConfig) {
  rememberAdGap(cfg.refreshIntervalSec || 60);
}

/** Warm only the saved providers' connections, without fetching or firing any ad. */
function warmAdConnections(cfg: AdsterraConfig) {
  if (typeof document === "undefined" || !cfg.enabled) return;
  const urls = [cfg.directLink];
  for (const snippet of [cfg.popunder, cfg.streamLink]) {
    if (isHttpAdUrl(snippet)) urls.push(snippet);
    else {
      const parsed = document.createElement("div"); parsed.innerHTML = snippet;
      parsed.querySelectorAll("script[src]").forEach(script => urls.push(script.getAttribute("src") || ""));
    }
  }
  for (const raw of urls) {
    try {
      const url = new URL(raw, location.href);
      if (url.protocol !== "https:" || url.origin === location.origin) continue;
      if (document.head.querySelector(`link[data-adsterra-connection][href="${url.origin}"]`)) continue;
      const link = document.createElement("link");
      link.rel = "preconnect"; link.href = url.origin; link.crossOrigin = "anonymous";
      link.dataset.adsterraConnection = "true"; link.dataset.adsterraOwned = "true";
      document.head.appendChild(link);
    } catch { /* malformed/empty saved fields are never network requests */ }
  }
}

export async function getAdsterraConfig(): Promise<AdsterraConfig> {
  if (cached) return cached;
  if (cachedPromise) return cachedPromise;
  cachedPromise = (async () => {
    try {
      const snap = await get(ref(db, "settings/adsterra"));
      cached = normalize(snap.val());
    } catch {
      cached = { ...DEFAULT };
    }
    const config = cached || { ...DEFAULT };
    noteConfigGap(config);
    warmAdConnections(config);
    cachedPromise = null;
    return config;
  })();
  return cachedPromise;
}

export function subscribeAdsterraConfig(cb: (c: AdsterraConfig) => void) {
  return onValue(ref(db, "settings/adsterra"), (snap) => {
    cached = normalize(snap.val());
    noteConfigGap(cached);
    warmAdConnections(cached);
    cb(cached);
  });
}

export function setAdsterraPremium(p: boolean) {
  if (typeof window !== "undefined") window.__adsterraPremium = !!p;
}

function hasSnippets(cfg: AdsterraConfig) {
  return !!(cfg.popunder.trim() || cfg.streamLink.trim() || cfg.directLink.trim());
}

function isOwnedNode(node: Node) {
  return node instanceof HTMLElement && node.dataset.adsterraOwned === "true";
}

function clearCloseButton() {
  if (typeof window === "undefined") return;
  try { window.__adsterraCloseButton?.remove(); } catch {}
  window.__adsterraCloseButton = null;
}

function hasVisibleAdNodes() {
  if (typeof window === "undefined") return false;
  const tracked = window.__adsterraTrackedNodes;
  if (!tracked?.size) return false;

  for (const node of tracked) {
    if (!(node instanceof HTMLElement) || !node.isConnected) continue;
    const cs = window.getComputedStyle(node);
    if (cs.display === "none" || cs.visibility === "hidden" || cs.pointerEvents === "none") continue;
    if (node.offsetWidth > 0 || node.offsetHeight > 0 || node.querySelector("iframe")) return true;
  }

  return false;
}

function scheduleRefresh(cfg: AdsterraConfig, baseTs: number) {
  if (typeof window === "undefined") return;
  clearRefreshTimer();
}

function dismissVisibleAds(resetTimer = true) {
  if (typeof window === "undefined") return;
  removeTrackedNodes();
  clearContainer();
  clearCloseButton();
  if (resetTimer) {
    const cfg = window.__adsterraActiveConfig;
    if (cfg) scheduleRefresh(cfg, Date.now());
  }
}

function ensureCloseButton(cfg: AdsterraConfig) {
  if (typeof window === "undefined") return;
  if (!cfg.enabled || !hasSnippets(cfg)) {
    clearCloseButton();
    return;
  }
  if (window.__adsterraCloseButton?.isConnected) return;

  const button = document.createElement("button");
  button.type = "button";
  button.dataset.adsterraOwned = "true";
  button.setAttribute("aria-label", "Close ad");
  button.textContent = "Close ad";
  button.style.cssText = [
    "position:fixed",
    "top:12px",
    "right:12px",
    "z-index:2147483646",
    "padding:8px 12px",
    "border-radius:999px",
    "border:1px solid hsl(var(--border) / 0.7)",
    "background:hsl(var(--background) / 0.92)",
    "color:hsl(var(--foreground))",
    "box-shadow:0 10px 30px hsl(var(--background) / 0.45)",
    "font:600 12px/1 system-ui,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif",
    "letter-spacing:0",
    "cursor:pointer",
    "backdrop-filter:blur(10px)",
    "-webkit-backdrop-filter:blur(10px)",
  ].join(";");
  button.addEventListener("click", () => dismissVisibleAds(false));
  document.body.appendChild(button);
  window.__adsterraCloseButton = button;
}

// ---------- Tracking & cleanup ----------
function ensureContainer(): HTMLDivElement {
  if (typeof document === "undefined") throw new Error("No document");
  if (window.__adsterraContainer && window.__adsterraContainer.isConnected) {
    return window.__adsterraContainer;
  }
  const div = document.createElement("div");
  div.setAttribute("data-adsterra-root", "true");
  div.dataset.adsterraOwned = "true";
  div.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;overflow:hidden;pointer-events:none;z-index:2147483000";
  document.body.appendChild(div);
  window.__adsterraContainer = div;
  return div;
}

function removeNotificationLikeNode(node: HTMLElement | null) {
  if (!node || !(node instanceof HTMLElement) || !node.isConnected) return;
  if (isOwnedNode(node)) return;
}

function installPopunderThrottle() {
  if (typeof window === "undefined") return;
  if (window.__adsterraOpenWrapped) return;
  window.__adsterraOpenWrapped = true;
  const origOpen = window.open?.bind(window);
  if (!origOpen) return;
  window.__adsterraOpenOriginal = origOpen as typeof window.open;
  window.open = function (url?: string | URL, target?: string, features?: string): Window | null {
    try {
      const urlStr = String(url ?? "");
      // Treat empty / same-origin / hash links as legitimate app navigation.
      const isAppUrl =
        !urlStr ||
        urlStr.startsWith("#") ||
        urlStr.startsWith("/") ||
        urlStr.startsWith("mailto:") ||
        urlStr.startsWith("tel:") ||
        /^https?:\/\/(?:t\.me|telegram\.me)(?:\/|$)/i.test(urlStr) ||
        urlStr.startsWith(location.origin);
      // Ad-free zones (Global Chat): no sponsor tab may open from any tag.
      if (!isAppUrl && (window.__adsNoAdZone || 0) > 0) return null;
      if (!isAppUrl && window.__adsterraPlayerScopeActive) {
        let previousLock: string | null = null;
        try { previousLock = localStorage.getItem(AD_FIRE_LOCK_KEY); } catch {}
        const previousLast = window.__adsterraLastPopAt;
        if (!reserveAdFire()) return null;
        const opened = origOpen(url, target, features);
        if (opened) { noteRealOpen(); clearTagCap(); }
        else {
          try { if (previousLock === null) localStorage.removeItem(AD_FIRE_LOCK_KEY); else localStorage.setItem(AD_FIRE_LOCK_KEY, previousLock); } catch {}
          window.__adsterraLastPopAt = previousLast;
        }
        return opened;
      }
    } catch {}
    return origOpen(url as any, target as any, features as any);
  } as typeof window.open;
}

export function isHttpAdUrl(value: string): boolean {
  try { const u = new URL(value.trim()); return ["https:", "http:"].includes(u.protocol) && !u.username && !u.password && !/[<>\s]/.test(value.trim()); } catch { return false; }
}

/** Open inside the gesture, detach the opener before navigating, and count only a real tab. */
function openSponsor(url: string): boolean {
  if (!isHttpAdUrl(url) || inNoAdZone()) return false;
  let oldLock: string | null = null;
  try { oldLock = localStorage.getItem(AD_FIRE_LOCK_KEY); } catch {}
  const oldLast = window.__adsterraLastPopAt;
  if (!reserveAdFire()) return false;
  try {
    const opener = window.__adsterraOpenOriginal || window.open;
    const tab = opener.call(window, "about:blank", "_blank");
    if (tab) {
      tab.opener = null;
      tab.location.replace(url.trim());
      noteRealOpen();
      return true;
    }
  } catch { /* blocked tabs never count as shown */ }
  try { if (oldLock === null) localStorage.removeItem(AD_FIRE_LOCK_KEY); else localStorage.setItem(AD_FIRE_LOCK_KEY, oldLock); } catch {}
  window.__adsterraLastPopAt = oldLast;
  return false;
}

function startObserver() {
  if (typeof window === "undefined") return;

  if (window.__adsterraObserver) return;
  if (!window.__adsterraTrackedNodes) window.__adsterraTrackedNodes = new Set();
  const tracked = window.__adsterraTrackedNodes;
  if (!tracked) return;
  const obs = new MutationObserver((mutations) => {
    if (!window.__adsterraPlayerScopeActive) return;
    for (const m of mutations) {
      m.addedNodes.forEach((node) => {
        // Skip nodes we added ourselves through the container
        if (node === window.__adsterraContainer) return;
        if (isOwnedNode(node)) return;
        // Track only direct children of <body>, <html>, or <head> — that's
        // where Adsterra typically attaches its fixed social bar/popunder
        // helpers. Avoid touching unrelated app DOM.
        const parent = (node as Node).parentNode;
        if (parent === document.body || parent === document.documentElement || parent === document.head) {
          tracked.add(node);
          window.setTimeout(() => removeNotificationLikeNode(node as HTMLElement), 80);
        }
      });
    }
  });

  obs.observe(document.documentElement, { childList: true, subtree: true });
  window.__adsterraObserver = obs;
}

function stopObserver() {
  if (typeof window === "undefined") return;
  try { window.__adsterraObserver?.disconnect(); } catch {}
  window.__adsterraObserver = null;
}

function removeTrackedNodes() {
  if (typeof window === "undefined") return;
  const tracked = window.__adsterraTrackedNodes;
  if (!tracked) return;
  tracked.forEach((node) => {
    try {
      if ((node as ChildNode).isConnected) (node as ChildNode).remove();
    } catch {}
  });
  tracked.clear();
}

function removeKnownAdResidue() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const shouldSkip = (el: HTMLElement) => {
    if (el.id === "root") return true;
    if (el.closest("[data-sonner-toaster], [data-radix-portal], [data-vaul-drawer]") || el.matches("[data-sonner-toaster], [data-radix-portal], [data-vaul-drawer]")) return true;
    return false;
  };
  const looksLikeAd = (el: HTMLElement) => {
    const fingerprint = `${el.id || ""} ${el.className || ""} ${el.getAttribute("data-zone") || ""} ${el.getAttribute("data-cfasync") || ""}`.toLowerCase();
    if (/adsterra|social.?bar|popunder|invoke|atcontainer|ads?[-_]/i.test(fingerprint)) return true;
    if (el.querySelector('script[src*="adsterra"], script[src*="highperformanceformat"], script[src*="profitabledisplaynetwork"], iframe[src*="adsterra"], iframe[src*="highperformanceformat"], iframe[src*="profitabledisplaynetwork"]')) return true;
    try {
      const cs = window.getComputedStyle(el);
      const zi = Number.parseInt(cs.zIndex || "0", 10);
      if (cs.position === "fixed" && zi >= 10000 && (el.querySelector("iframe") || /ad|banner|pop|social/i.test(fingerprint))) return true;
    } catch {}
    return false;
  };

  Array.from(document.body.children).forEach((node) => {
    if (!(node instanceof HTMLElement) || shouldSkip(node)) return;
    if (isOwnedNode(node) || looksLikeAd(node)) {
      try { node.remove(); } catch {}
    }
  });
}

function clearRefreshTimer() {
  if (typeof window === "undefined") return;
  if (window.__adsterraRefreshTimer) {
    window.clearTimeout(window.__adsterraRefreshTimer);
    window.__adsterraRefreshTimer = undefined;
  }
}

function injectSnippet(snippet: string, container: HTMLElement, urlIsScript = false) {
  let trimmed = (snippet || "").trim();
  if (!trimmed) return [] as Promise<void>[];

  if (/^https?:\/\//i.test(trimmed) && !trimmed.includes("<")) {
    if (!urlIsScript) return [] as Promise<void>[];
    trimmed = `<script src="${trimmed}"></script>`;
  }

  const tmp = document.createElement("div");
  tmp.innerHTML = trimmed;

  // Move non-script nodes first (Adsterra often wants a <div id="..."></div>
  // mount point alongside the script).
  const scripts: HTMLScriptElement[] = [];
  const pending: Promise<void>[] = [];
  Array.from(tmp.childNodes).forEach((node) => {
    if (node.nodeType === 1 && (node as Element).tagName === "SCRIPT") {
      scripts.push(node as HTMLScriptElement);
    } else {
      container.appendChild(node);
    }
  });

  // Recreate real script elements so the browser actually executes them.
  scripts.forEach((old) => {
    const s = document.createElement("script");
    Array.from(old.attributes).forEach((a) => s.setAttribute(a.name, a.value));
    if (old.textContent) s.textContent = old.textContent;
    if (s.src) s.async = true;
    pending.push(new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      if (s.src) {
        s.addEventListener("load", () => { window.__adsterraScriptOk = true; finish(); }, { once: true });
        s.addEventListener("error", () => { window.__adsterraScriptOk = false; finish(); }, { once: true });
        window.setTimeout(finish, 8000);
      } else {
        queueMicrotask(finish);
      }
    }));
    container.appendChild(s);
  });

  return pending;
}

function clearContainer() {
  if (typeof window === "undefined") return;
  const c = window.__adsterraContainer;
  if (c) {
    try { c.innerHTML = ""; } catch {}
  }
}

async function injectOnce(cfg: AdsterraConfig) {
  if (typeof window === "undefined") return;
  if (!window.__adsterraPlayerScopeActive) return;
  if (window.__adsterraPremium) return;
  if (!cfg.enabled || !hasSnippets(cfg)) {
    dismissVisibleAds(false);
    return;
  }

  const container = ensureContainer();
  startObserver();

  const pending: Promise<void>[] = [];
  // Social bar is a persistent placement — inject it once per session only.
  // Re-injecting it on every cycle is what made it fire "second by second".
  if (!(window as any).__adsterraSocialDone) {
    (window as any).__adsterraSocialDone = true;
    pending.push(...injectSnippet(cfg.streamLink, container, true));
  }
  // A popunder tag registers document-level click listeners. Re-injecting the
  // same tag every cycle stacks those listeners and makes one tap open many
  // ads. Mount it exactly once per page session and let the network's own tag
  // handle subsequent eligible clicks/frequency capping.
  if (!window.__adsterraPopunderMounted && cfg.popunder.trim() && !isHttpAdUrl(cfg.popunder)) {
    window.__adsterraPopunderMounted = true;
    pending.push(...injectSnippet(cfg.popunder, container));
  }
  if (pending.length) {
    await Promise.allSettled(pending);
  }

  if (hasVisibleAdNodes()) ensureCloseButton(cfg);
  else clearCloseButton();
}

async function mountAdCycle(cfg: AdsterraConfig, fromTimer = false) {
  if (typeof window === "undefined") return;
  if (!window.__adsterraPlayerScopeActive || window.__adsterraPremium) return;

  const nextCycleId = (window.__adsterraCycleId ?? 0) + 1;
  window.__adsterraCycleId = nextCycleId;
  window.__adsterraActiveConfig = cfg;
  if (!fromTimer) clearRefreshTimer();

  const run = (async () => {
    await injectOnce(cfg);
    if (window.__adsterraCycleId !== nextCycleId) return;

    window.__adsterraLastLoadAt = Date.now();
    scheduleRefresh(cfg, window.__adsterraLastLoadAt);
  })();

  window.__adsterraMountPromise = run;
  try {
    await run;
  } finally {
    if (window.__adsterraMountPromise === run) {
      window.__adsterraMountPromise = null;
    }
  }
}

export function enterAdsterraPlayerScope() {
  if (typeof window === "undefined") return;
  removeKnownAdResidue();
  window.__adsterraPlayerScopeActive = true;
  installPopunderThrottle();
  hookPageLeave();
}

/** Ad-free zone (Global Chat): blocks every sponsor tab and clears ad residue while
 *  mounted. Returns the exit function. Counted so nested zones never re-enable ads early. */
export function enterNoAdZone(): () => void {
  if (typeof window === "undefined") return () => {};
  installPopunderThrottle();
  window.__adsNoAdZone = (window.__adsNoAdZone || 0) + 1;
  dismissVisibleAds(false);
  removeKnownAdResidue();
  const sweep = window.setInterval(removeKnownAdResidue, 1500);
  // Tags that open sponsor tabs through a detached <a target=_blank> instead of window.open.
  const blockAnchor = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a || document.getElementById("root")?.contains(a)) return;
    if (a.href && !a.href.startsWith(location.origin)) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  document.addEventListener("click", blockAnchor, true);
  let done = false;
  return () => {
    if (done) return; done = true;
    window.clearInterval(sweep);
    document.removeEventListener("click", blockAnchor, true);
    window.__adsNoAdZone = Math.max(0, (window.__adsNoAdZone || 1) - 1);
  };
}
export const inNoAdZone = () => typeof window !== "undefined" && (window.__adsNoAdZone || 0) > 0;

export function exitAdsterraPlayerScope() {
  if (typeof window === "undefined") return;
  window.__adsterraPlayerScopeActive = false;
  clearRefreshTimer();
  stopObserver();
  dismissVisibleAds(false);
  removeKnownAdResidue();
  window.setTimeout(removeKnownAdResidue, 250);
  window.setTimeout(removeKnownAdResidue, 1200);
  try { window.__adsterraContainer?.remove(); } catch {}
  window.__adsterraContainer = null;
  if (window.__adsterraConfigUnsub) {
    try { window.__adsterraConfigUnsub(); } catch {}
    window.__adsterraConfigUnsub = null;
  }
  window.__adsterraActiveConfig = null;
  window.__adsterraCycleId = 0;
  window.__adsterraLastLoadAt = undefined;
  window.__adsterraMountPromise = null;
  window.__adsterraLastConfigJson = undefined;
}

/**
 * Release ONE ad cycle. Pacing (how often this may be called) is owned by
 * `src/lib/adPacing.ts` — this function no longer keeps its own cool-down,
 * so the ad script is never hammered into a permanent network cool-down.
 */
async function loadAdsterraSlots(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (!window.__adsterraPlayerScopeActive) return false;
  if (window.__adsterraPremium) return false;

  const cfg = await getAdsterraConfig();
  if (!cfg.enabled || (!cfg.popunder.trim() && !cfg.streamLink.trim())) return false;
  if (window.__adsterraPopunderMounted) return false;
  const json = JSON.stringify(cfg);

  if (!window.__adsterraConfigUnsub) {
    window.__adsterraConfigUnsub = subscribeAdsterraConfig((nextCfg) => {
      window.__adsterraLastConfigJson = JSON.stringify(nextCfg);
      window.__adsterraActiveConfig = nextCfg;
    });
  }

  if (window.__adsterraMountPromise) {
    await window.__adsterraMountPromise;
    return false;
  }

  window.__adsterraLastConfigJson = json;
  await mountAdCycle(cfg);
  return true;
}

/**
 * Mount the pop-under tags shortly before the first ad slot opens. A tag
 * injected during the tap itself loads too late for that tap, so the first
 * slot used to open nothing; mounted ahead, the first eligible tap opens an ad.
 */
export async function preloadAdTags(): Promise<boolean> {
  try { return await loadAdsterraSlots(); } catch { return false; }
}

/**
 * Fire a standalone Adsterra pop-under ad (no player scope needed).
 * Safe for use inside a user-gesture handler (e.g. Claim button).
 *   • Direct URL → open new tab.
 *   • <script> snippet → inject script tags so Adsterra's popunder hook
 *     attaches to this gesture.
 * Never calls window.open() with a non-URL string.
 */
export async function firePopunderAd(): Promise<boolean> {
  if (typeof window === "undefined" || inNoAdZone() || window.__adsterraPremium) return false;
  // Warm this config on page mount so the real click never waits for Firebase.
  const cfg = cached;
  if (!cfg) { void getAdsterraConfig(); return false; }
  if (!cfg.enabled) return false;
  const script = cfg.popunder.trim();
  const direct = isHttpAdUrl(script) ? script : cfg.directLink.trim();
  if (isHttpAdUrl(direct)) return openSponsor(direct);
  if (!script) return false;
  // A provider hook already mounted in the player can consume this same click.
  if (window.__adsterraPopunderMounted) {
    const askedAt = Date.now();
    window.__adsterraTagAskedAt = askedAt;
    await new Promise(resolve => window.setTimeout(resolve, TAG_VERIFY_MS));
    return tagOpenedSince(askedAt);
  }
  // No fallback URL exists: prepare the real tag for a later gesture, never claim an impression.
  const container = ensureContainer();
  window.__adsterraPopunderMounted = true;
  await Promise.allSettled(injectSnippet(script, container));
  return false;
}

/** What one release did: opened the Direct Link, handed the click to the
 *  pop-under tag (must be verified), only mounted the tag, or nothing. */
export type AdRelease = "direct" | "tag" | "mounted" | "none";

/**
 * Anti-adblock release cycle.
 *
 * 1. The Adsterra pop-under tag is mounted exactly once per page session
 *    (re-injecting stacks click handlers → ad storms).
 * 2. Every eligible click after the cool-down releases ONE ad:
 *      • always prefer the mounted pop-under tag; never replace a healthy
 *        tag with a scheduled Direct Link turn;
 *      • when the tag is blocked or has hit its own frequency cap (it did
 *        not open a tab last time), the Direct Link opens synchronously
 *        inside the gesture — so ads keep running for the whole session.
 */
export async function releaseAd(): Promise<AdRelease> {
  if (typeof window === "undefined") return "none";
  if (window.__adsterraPremium || inNoAdZone()) return "none";

  const cfg = cached || (await getAdsterraConfig());
  if (!cfg.enabled) return "none";

  const script = (cfg.popunder || "").trim();
  const direct = isHttpAdUrl(script) ? script : (cfg.directLink || "").trim();
  if (!direct && !script) return "none";

  const now = Date.now();
  const lastPop = window.__adsterraPopFiredAt || 0;
  if (now - lastPop < getAdGapMs()) return "none";

  const mounted = !!window.__adsterraPopunderMounted;
  const scriptBlocked = window.__adsterraScriptOk === false;
  const tagCapped = now < tagCappedUntil();
  const cycle = (window.__adsterraCycleCount ?? 0) + 1;

  // Direct-link path — must run synchronously inside the user gesture.
  const useDirect = isHttpAdUrl(direct) && (scriptBlocked || !script || isHttpAdUrl(script) || tagCapped);
  if (useDirect) {
    if (!openSponsor(direct)) return "none";
    window.__adsterraCycleCount = cycle;
    return "direct";
  }

  if (!script) return "none";
  window.__adsterraCycleCount = cycle;
  if (mounted) {
    // The tag's own click listener runs right after this one; the caller
    // verifies with tagOpenedSince() whether it really opened a tab.
    window.__adsterraTagAskedAt = now;
    return "tag";
  }
  return (await loadAdsterraSlots()) ? "mounted" : "none";
}
