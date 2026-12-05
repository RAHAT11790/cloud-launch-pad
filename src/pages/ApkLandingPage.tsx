import { useEffect, useMemo, useState } from "react";
import { Bell, Download, MessagesSquare, PlayCircle, RefreshCw, ShieldCheck, Smartphone, Sparkles, Zap, CheckCircle2, Send } from "lucide-react";
import { useAppMode, splitLines } from "@/lib/appMode";
import { subscribeToAppUpdate } from "@/lib/appUpdateAdmin";
import { triggerApkDownload } from "@/lib/apkDownload";
import { useBranding } from "@/hooks/useBranding";
import shotHome from "@/assets/apk/shot-home.webp.asset.json";
import shotSeries from "@/assets/apk/shot-series.webp.asset.json";
import shotDetail from "@/assets/apk/shot-detail.webp.asset.json";
import shotMovies from "@/assets/apk/shot-movies.webp.asset.json";
import shotProfile from "@/assets/apk/shot-profile.webp.asset.json";

const BUILT_IN_SHOTS = [shotHome.url, shotSeries.url, shotDetail.url, shotMovies.url, shotProfile.url];

const DEFAULT_FEATURES = [
  "Every anime series and movie in Hindi, Tamil, Telugu and more",
  "Smoother HD player with fast server switching",
  "Download episodes and watch offline",
  "Instant notification when a new episode is out",
  "Automatic in-app updates — always the latest version",
  "Global chat, profile studio, coins and Premium",
];
const FEATURE_ICONS = [PlayCircle, Zap, Download, Bell, RefreshCw, MessagesSquare];

const STEPS = [
  { t: "Download the APK", d: "Tap the download button and wait for the file to finish." },
  { t: "Allow installation", d: "If Android asks, allow \"Install unknown apps\" for Chrome." },
  { t: "Install & open", d: "Open the downloaded file, tap Install, then sign in with your same account." },
];

export default function ApkLandingPage() {
  const { cfg } = useAppMode();
  const brand = useBranding();
  const [update, setUpdate] = useState<Record<string, unknown> | null>(null);
  useEffect(() => subscribeToAppUpdate(setUpdate), []);
  useEffect(() => { document.title = `Download the ${brand.siteName || "RS ANIME03"} app`; }, [brand.siteName]);

  const siteName = brand.siteName || "RS ANIME03";
  const logo = brand.logoUrl || "/rs-icon.png";
  const url = cfg.downloadUrl || String(update?.downloadUrl || "");
  const version = cfg.versionName || String(update?.versionName || "");
  const size = cfg.apkSizeLabel || (Number(update?.apkSize) > 0 ? `${(Number(update?.apkSize) / 1048576).toFixed(1)} MB` : "");
  const features = splitLines(cfg.features).length ? splitLines(cfg.features) : DEFAULT_FEATURES;
  const shots = useMemo(() => (splitLines(cfg.screenshots).length ? splitLines(cfg.screenshots) : BUILT_IN_SHOTS), [cfg.screenshots]);
  const [started, setStarted] = useState(false);

  const download = () => {
    if (!url) return;
    if (triggerApkDownload(url, `${siteName.replace(/\s+/g, "-")}${version ? `-${version}` : ""}.apk`)) setStarted(true);
  };

  const DownloadButton = ({ className = "" }: { className?: string }) => (
    <button type="button" onClick={download} disabled={!url}
      className={`apk-cta flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-primary text-base font-extrabold text-primary-foreground active:scale-[0.98] disabled:opacity-60 ${className}`}>
      <Download size={22} strokeWidth={2.6} />
      {url ? (started ? "Downloading… tap again if needed" : "Download APK") : "Download link coming soon"}
    </button>
  );

  return (
    <main className="apk-page min-h-dvh bg-background text-foreground">
      <div className="apk-glow" aria-hidden />
      <div className="relative mx-auto w-full max-w-md px-5 pb-28 pt-8">
        {/* Header */}
        <header className="flex flex-col items-center text-center">
          <img src={logo} alt={siteName} className="apk-logo h-24 w-24 rounded-[28px] object-cover" />
          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
            <Smartphone size={13} /> Official Android app
          </span>
          <h1 className="mt-3 text-[28px] font-black leading-tight">{cfg.headline}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{cfg.description}</p>
        </header>

        {/* Download card */}
        <section className="mt-6 rounded-3xl border border-border bg-card/80 p-4 backdrop-blur">
          <div className="mb-4 grid grid-cols-3 divide-x divide-border text-center">
            <div><p className="text-[10px] uppercase text-muted-foreground">Version</p><p className="text-sm font-bold">{version || "Latest"}</p></div>
            <div><p className="text-[10px] uppercase text-muted-foreground">Size</p><p className="text-sm font-bold">{size || "—"}</p></div>
            <div><p className="text-[10px] uppercase text-muted-foreground">Price</p><p className="text-sm font-bold">Free</p></div>
          </div>
          <DownloadButton />
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck size={13} className="text-primary" /> Safe & signed · Android 7.0 or newer
          </p>
        </section>

        {/* Screenshots */}
        <section className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Sparkles size={18} className="text-primary" /> Inside the app</h2>
          <div className="apk-shots -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
            {shots.map((src, i) => (
              <img key={src + i} src={src} alt={`App screenshot ${i + 1}`} loading={i < 2 ? "eager" : "lazy"}
                className="aspect-[9/19.5] w-[46%] shrink-0 snap-start rounded-2xl border border-border bg-muted object-cover" />
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-extrabold">Why use the app</h2>
          <ul className="space-y-2.5">
            {features.map((f, i) => {
              const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length];
              return (
                <li key={f + i} className="flex items-center gap-3 rounded-2xl border border-border bg-card/60 p-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary"><Icon size={20} /></span>
                  <span className="text-sm font-medium leading-snug">{f}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Install steps */}
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-extrabold">How to install</h2>
          <ol className="space-y-3">
            {STEPS.map((s, i) => (
              <li key={s.t} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-black text-primary-foreground">{i + 1}</span>
                <div><p className="text-sm font-bold">{s.t}</p><p className="text-xs leading-relaxed text-muted-foreground">{s.d}</p></div>
              </li>
            ))}
          </ol>
          <p className="mt-4 flex items-start gap-2 rounded-2xl border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
            <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-primary" />
            Your account, coins, Premium and watch history stay the same — just sign in inside the app.
          </p>
        </section>

        {cfg.telegramUrl && (
          <a href={cfg.telegramUrl} target="_blank" rel="noopener noreferrer"
            className="mt-6 flex h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-card text-sm font-bold">
            <Send size={17} className="text-primary" /> Join our Telegram for help
          </a>
        )}

        <p className="mt-8 text-center text-[11px] text-muted-foreground">© {siteName}</p>
      </div>

      {/* Sticky download bar */}
      <div className="apk-sticky fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/90 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto max-w-md"><DownloadButton className="h-12 text-[15px]" /></div>
      </div>
    </main>
  );
}
