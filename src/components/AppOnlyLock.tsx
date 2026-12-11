import { useEffect, useState } from "react";
import { Download, Loader2, X, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { APP_PAGE_PATH } from "@/lib/appMode";
import { openInApp } from "@/lib/appOnlyLock";
import AndroidGlyph from "@/components/AndroidGlyph";

export type AppOnlyNotice = {
  animeId: string;
  title?: string;
  poster?: string;
  label: string;      // "S1 · Episode 3" or "This movie"
  query: string;      // deep-link query (?s=&e=&ep=)
  freeCount?: number; // free website episodes in this series
};

const PERKS = ["Every episode & movie", "Smooth HD playback", "Free to install"];

/** Shown when a series episode or movie is app-only in APK mode. */
export default function AppOnlyLock({ notice, onDismiss, inPlayer }: { notice: AppOnlyNotice; onDismiss: () => void; inPlayer?: boolean }) {
  const navigate = useNavigate();
  const [trying, setTrying] = useState(false);

  useEffect(() => {
    // Stop whatever plays behind the wall (decorative backdrops keep running).
    document.querySelectorAll<HTMLVideoElement>("video:not([data-bg-media])").forEach((v) => { try { v.pause(); } catch { /* ignore */ } });
  }, []);

  const appPage = `${window.location.origin}${APP_PAGE_PATH}`;
  const goToApp = () => {
    setTrying(true);
    if (!openInApp(notice.animeId, notice.query, appPage)) navigate(APP_PAGE_PATH);
    window.setTimeout(() => setTrying(false), 2500);
  };
  const download = () => navigate(APP_PAGE_PATH);
  const free = Number(notice.freeCount || 0);

  return (
    <div
      className={`fixed inset-0 ${inPlayer ? "z-[400]" : "z-[260]"} flex items-end justify-center sm:items-center`}
      role="dialog" aria-modal="true" aria-label="Watch in the app"
    >
      <button aria-label="Close" onClick={onDismiss} className="app-lock-scrim absolute inset-0" />
      <div className="app-lock-sheet relative w-full max-w-[420px] overflow-hidden rounded-t-[28px] sm:rounded-[28px]">
        <div className="relative h-[150px] overflow-hidden">
          {notice.poster ? <img src={notice.poster} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover blur-[2px]" /> : null}
          <div className="app-lock-hero-fade absolute inset-0" />
          <span className="mx-auto mt-2.5 block h-1 w-10 rounded-full bg-foreground/30 sm:hidden" />
          <button onClick={onDismiss} aria-label="Close" className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-background/60 text-foreground backdrop-blur">
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-0 left-5 flex items-end gap-3">
            {notice.poster ? <img src={notice.poster} alt="" className="h-[92px] w-[64px] rounded-xl object-cover ring-2 ring-background shadow-xl" /> : null}
            <span className="app-lock-droid mb-1 flex h-11 w-11 items-center justify-center rounded-2xl">
              <AndroidGlyph className="h-6 w-6" />
            </span>
          </div>
        </div>

        <div className="px-5 pb-6 pt-4">
          <div className="flex items-center gap-2">
            <span className="app-lock-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em]">
              <AndroidGlyph className="h-3 w-3" /> App only
            </span>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[10.5px] font-bold text-secondary-foreground">{notice.label}</span>
          </div>
          <h3 className="mt-3 text-[20px] font-extrabold leading-tight text-foreground">Watch this in the app</h3>
          {notice.title ? <p className="mt-1 line-clamp-1 text-[13px] font-semibold text-muted-foreground">{notice.title}</p> : null}
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
            {free > 0
              ? `${free === 1 ? "Episode 1 is" : `Episodes 1–${free} are`} free on the website. The rest play in the RS ANIME03 Android app.`
              : "This title plays only in the RS ANIME03 Android app."}
          </p>

          <ul className="mt-3 grid grid-cols-3 gap-1.5">
            {PERKS.map((p) => (
              <li key={p} className="app-lock-perk flex flex-col items-center gap-1 rounded-xl px-1.5 py-2 text-center text-[10.5px] font-semibold leading-tight text-foreground">
                <Check className="h-3.5 w-3.5 text-primary" strokeWidth={3} />{p}
              </li>
            ))}
          </ul>

          <button onClick={goToApp} disabled={trying} className="app-lock-primary mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[14.5px] font-black active:scale-[0.98] disabled:opacity-80">
            {trying ? <Loader2 className="h-4 w-4 animate-spin" /> : <AndroidGlyph className="h-5 w-5" />}
            {trying ? "Opening the app…" : "Go to App"}
          </button>
          <button onClick={download} className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-secondary py-3 text-[13.5px] font-bold text-secondary-foreground active:scale-[0.98]">
            <Download className="h-4 w-4" /> Download App
          </button>
          <p className="mt-3 text-center text-[11px] text-muted-foreground">No app yet? "Go to App" opens the download page.</p>
        </div>
      </div>
    </div>
  );
}
