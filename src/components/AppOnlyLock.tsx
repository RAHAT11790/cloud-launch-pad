import { useEffect, useState } from "react";
import { Download, Lock, Smartphone, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { APP_PAGE_PATH } from "@/lib/appMode";
import { openInApp } from "@/lib/appOnlyLock";

export type AppOnlyNotice = {
  animeId: string;
  title?: string;
  poster?: string;
  label: string;      // "S1 · Episode 3" or "Movie"
  query: string;      // deep-link query (?s=&e=&ep=)
  freeCount?: number; // free website episodes in this series
};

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

  return (
    <div
      className={`fixed inset-0 ${inPlayer ? "z-[400]" : "z-[260]"} flex items-end justify-center sm:items-center`}
      role="dialog" aria-modal="true" aria-label="Watch in the app"
    >
      {notice.poster ? (
        <img src={notice.poster} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-xl" />
      ) : null}
      <div className="absolute inset-0 app-lock-scrim" />
      <div className="relative w-full max-w-[420px] px-4 pb-6 sm:pb-0">
        <div className="app-lock-card relative overflow-hidden rounded-3xl p-5 pt-6 text-center">
          <button onClick={onDismiss} aria-label="Close" className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-foreground/10 text-foreground/80">
            <X className="h-4 w-4" />
          </button>
          <div className="relative mx-auto mb-4 h-[92px] w-[68px]">
            {notice.poster ? <img src={notice.poster} alt="" className="h-full w-full rounded-xl object-cover shadow-lg" /> : <div className="h-full w-full rounded-xl bg-muted" />}
            <span className="app-lock-badge absolute -bottom-2 -right-3 flex h-9 w-9 items-center justify-center rounded-full">
              <Lock className="h-4 w-4" />
            </span>
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.22em] text-primary">App only</p>
          <h3 className="mt-1 text-[18px] font-extrabold leading-tight text-foreground">{notice.label} is in the app</h3>
          {notice.title ? <p className="mt-1 line-clamp-1 text-[12.5px] text-muted-foreground">{notice.title}</p> : null}
          <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">
            Not available on the website. Open the free RS ANIME03 app to watch every episode and movie.
          </p>
          <button onClick={goToApp} disabled={trying} className="app-lock-primary mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[14px] font-black active:scale-[0.98] disabled:opacity-80">
            <Smartphone className="h-4 w-4" /> {trying ? "Opening the app…" : "Go to App"}
          </button>
          <button onClick={download} className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-secondary py-3 text-[13.5px] font-bold text-foreground active:scale-[0.98]">
            <Download className="h-4 w-4" /> Download App
          </button>
          <p className="mt-3 text-[11px] text-muted-foreground">No app yet? "Go to App" takes you to the download page.</p>
        </div>
      </div>
    </div>
  );
}
