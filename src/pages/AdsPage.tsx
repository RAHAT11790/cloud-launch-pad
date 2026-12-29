import { useEffect, useRef, useState } from "react";
import { getAdsterraConfig, isHttpAdUrl } from "@/lib/adsterraAds";

// Ad-only page for the Android app's WebView: runs the admin-saved Adsterra
// Popunder on the site's own domain. Popunder only: no Smartlink, nothing else.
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
  const settled = useRef(false);
  const left = useRef(0);

  useEffect(() => {
    let alive = true;
    let timer = 0;
    const fail = () => {
      window.clearTimeout(timer);
      if (!alive || settled.current) return;
      settled.current = true;
      setPhase("done");
      tellApp("none");
    };
    const onLeave = () => { left.current = Date.now(); };
    const onHide = () => { if (document.visibilityState === "hidden") onLeave(); };
    window.addEventListener("blur", onLeave);
    document.addEventListener("visibilitychange", onHide);

    void getAdsterraConfig().then((cfg) => {
      if (!alive) return;
      const pop = cfg.enabled !== false ? cfg.popunder.trim() : "";
      if (!pop) { fail(); return; }
      timer = window.setTimeout(fail, SCRIPT_WAIT_MS);
      injectSnippet(pop, document.body, fail, () => {
        window.clearTimeout(timer);
        if (alive && !settled.current) setPhase("tap");
      });
    }).catch(fail);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.removeEventListener("blur", onLeave);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  // The Popunder tag opens its sponsor tab on the visitor's own tap; a tap that opened nothing leaves the page ready for the next one.
  const onTap = () => {
    if (settled.current) return;
    const asked = Date.now();
    window.setTimeout(() => {
      if (settled.current || left.current < asked) return;
      settled.current = true;
      setPhase("done");
      tellApp("popunder");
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
