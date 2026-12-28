import { useEffect, useRef, useState } from "react";
import { getAdsterraConfig, isHttpAdUrl } from "@/lib/adsterraAds";
import { pickAppAdFormat, type AppAdFormat } from "@/lib/appAdsPick";

// Ad-only page for the Android app's WebView: runs the admin-saved Adsterra
// Popunder (70%) or Smartlink (30%) on the site's own domain. Nothing else.
const SCRIPT_WAIT_MS = 6000;
const OPEN_VERIFY_MS = 1500;

type Bridge = { onAdDone?: (kind: string) => void };
function tellApp(kind: string) {
  try { (window as unknown as { RSAds?: Bridge }).RSAds?.onAdDone?.(kind); } catch { /* no bridge */ }
}

function injectSnippet(snippet: string, host: HTMLElement, onError: () => void, onLoad: () => void) {
  const scripts: HTMLScriptElement[] = [];
  if (isHttpAdUrl(snippet.trim())) {
    const s = document.createElement("script"); s.src = snippet.trim(); scripts.push(s);
  } else {
    const box = document.createElement("div"); box.innerHTML = snippet;
    box.querySelectorAll("script").forEach((old) => {
      const s = document.createElement("script");
      Array.from(old.attributes).forEach((a) => s.setAttribute(a.name, a.value));
      if (!old.src) s.text = old.textContent || "";
      scripts.push(s);
    });
  }
  const remote = scripts.filter((s) => s.src);
  if (!remote.length) { onError(); return; }
  let loaded = 0;
  scripts.forEach((s) => {
    s.async = false;
    if (s.src) { s.onerror = onError; s.onload = () => { if (++loaded === remote.length) onLoad(); }; }
    host.appendChild(s);
  });
}

export default function AdsPage() {
  const [phase, setPhase] = useState<"loading" | "tap" | "done">("loading");
  const smartlink = useRef("");
  const settled = useRef(false);
  const left = useRef(0);

  useEffect(() => {
    let alive = true;
    let timer = 0;
    const finish = (kind: AppAdFormat) => { if (alive) { setPhase("done"); tellApp(kind); } };
    const goSmartlink = () => {
      if (settled.current) return;
      settled.current = true;
      if (smartlink.current) { tellApp("smartlink"); window.location.replace(smartlink.current); }
      else finish("none");
    };
    const onLeave = () => { left.current = Date.now(); };
    const onHide = () => { if (document.visibilityState === "hidden") onLeave(); };
    window.addEventListener("blur", onLeave);
    document.addEventListener("visibilitychange", onHide);

    void getAdsterraConfig().then((cfg) => {
      if (!alive) return;
      const on = cfg.enabled !== false;
      const pop = on ? cfg.popunder.trim() : "";
      smartlink.current = on && isHttpAdUrl(cfg.directLink.trim()) ? cfg.directLink.trim() : "";
      const kind = pickAppAdFormat(Math.random(), !!pop, !!smartlink.current);
      if (kind !== "popunder") { goSmartlink(); return; }
      timer = window.setTimeout(goSmartlink, SCRIPT_WAIT_MS);
      injectSnippet(pop, document.body, () => { window.clearTimeout(timer); goSmartlink(); }, () => {
        window.clearTimeout(timer);
        if (alive && !settled.current) setPhase("tap");
      });
    });
    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.removeEventListener("blur", onLeave);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  // The Popunder tag opens its sponsor tab on this tap; if nothing opened, the Smartlink takes over.
  const onTap = () => {
    if (settled.current) return;
    const asked = Date.now();
    window.setTimeout(() => {
      if (settled.current) return;
      if (left.current >= asked) { settled.current = true; setPhase("done"); tellApp("popunder"); return; }
      settled.current = true;
      if (smartlink.current) { tellApp("smartlink"); window.location.replace(smartlink.current); }
      else { setPhase("done"); tellApp("none"); }
    }, OPEN_VERIFY_MS);
  };

  return (
    <main onClick={phase === "tap" ? onTap : undefined}
      className="fixed inset-0 grid place-items-center bg-background text-foreground px-6 text-center select-none">
      <div className="flex flex-col items-center gap-4">
        {phase === "loading" && <span className="h-9 w-9 rounded-full border-2 border-primary border-t-transparent animate-spin" aria-label="Loading" />}
        {phase === "tap" && (
          <>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Sponsored</p>
            <button type="button" className="rounded-2xl bg-primary px-8 py-3.5 text-[15px] font-extrabold text-primary-foreground active:scale-95 transition-transform">
              Tap to continue
            </button>
            <p className="text-xs text-muted-foreground">A sponsor page opens once. Thanks for supporting RS ANIME03.</p>
          </>
        )}
        {phase === "done" && <p className="text-sm font-semibold text-muted-foreground">Thanks! You can go back now.</p>}
      </div>
    </main>
  );
}
