import { useEffect, useMemo, useState } from "react";
import { Bell, Download, MessagesSquare, PlayCircle, RefreshCw, ShieldCheck, Smartphone, Sparkles, Zap, CheckCircle2, Send } from "lucide-react";
import { useAppMode, splitLines } from "@/lib/appMode";
import { subscribeToVersionUpdate } from "@/lib/appUpdateAdmin";
import { triggerApkDownload } from "@/lib/apkDownload";
import { useBranding } from "@/hooks/useBranding";
import { Button } from "@/components/ui/button";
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
  useEffect(() => subscribeToVersionUpdate(setUpdate), []);
  useEffect(() => { document.title = `Download the ${brand.siteName || "RS ANIME03"} app`; }, [brand.siteName]);

  const siteName = brand.siteName || "RS ANIME03";
  const logo = brand.logoUrl || "/rs-icon.png";
  const url = cfg.downloadUrl || String(update?.downloadUrl || "");
  const liveVersion = String(update?.version || update?.versionName || "");
  const version = cfg.versionName || liveVersion;
  const size = cfg.apkSizeLabel || (Number(update?.apkSize) > 0 ? `${(Number(update?.apkSize) / 1048576).toFixed(1)} MB` : "");
  const features = splitLines(cfg.features).length ? splitLines(cfg.features) : DEFAULT_FEATURES;
  const shots = useMemo(() => (splitLines(cfg.screenshots).length ? splitLines(cfg.screenshots) : BUILT_IN_SHOTS), [cfg.screenshots]);
  const [started, setStarted] = useState(false);

  const download = () => {
    if (!url) return;
    if (triggerApkDownload(url, `${siteName.replace(/\s+/g, "-")}${version ? `-${version}` : ""}.apk`)) setStarted(true);
  };

  const DownloadButton = ({ className = "" }: { className?: string }) => (
    <Button type="button" onClick={download} disabled={!url}
      className={`apk-cta h-14 w-full gap-2.5 whitespace-normal rounded-lg text-base font-bold leading-tight active:scale-[0.98] ${className}`}>
      <Download size={22} strokeWidth={2.6} />
      {url ? (started ? "Downloading… tap again if needed" : "Download APK") : "Download link coming soon"}
    </Button>
  );

  return (
    <main className="apk-page min-h-dvh bg-background text-foreground">
      <div className="relative mx-auto w-full max-w-lg px-5 pb-28 pt-6">
        {/* Header */}
        <header>
          <div className="mb-7 flex items-center justify-between border-b border-border pb-4"><span className="text-xs font-bold">{siteName}</span><span className="flex items-center gap-1.5 text-xs font-semibold text-primary"><Smartphone size={14} />Android app</span></div>
          <div className="flex items-center gap-4"><img src={logo} alt={siteName} className="apk-logo h-20 w-20 shrink-0 rounded-lg object-cover" /><div className="min-w-0"><p className="mb-1 text-xs font-semibold text-primary">OFFICIAL APP</p><h1 className="break-words text-2xl font-extrabold leading-tight">{siteName}</h1><p className="mt-1 text-xs text-muted-foreground">{cfg.headline}</p></div></div>
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{cfg.description}</p>
        </header>

        {/* Download card */}
        <section className="mt-5 border-b border-border pb-6">
          <div className="mb-5 grid grid-cols-3 divide-x divide-border border-y border-border py-4 text-center">
            <div className="min-w-0 px-1"><p className="text-[10px] uppercase text-muted-foreground">Version</p><p className="break-all text-sm font-bold tabular-nums">{version || "Latest"}</p></div>
            <div className="min-w-0 px-1"><p className="text-[10px] uppercase text-muted-foreground">Size</p><p className="break-words text-sm font-bold">{size || "—"}</p></div>
            <div><p className="text-[10px] uppercase text-muted-foreground">Price</p><p className="text-sm font-bold">Free</p></div>
          </div>
          <DownloadButton />
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck size={13} className="text-primary" /> Official download · Free
          </p>
        </section>

        {update?.active !== false && liveVersion === version && !!update?.changelog && <section className="border-b border-border py-5">
          <div className="flex items-center justify-between gap-3"><h2 className="text-base font-bold">What's new</h2><span className="break-all text-xs font-semibold text-primary">{version}</span></div>
          <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">{String(update.changelog)}</p>
        </section>}

        {/* Screenshots */}
        <section className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Sparkles size={18} className="text-primary" /> Inside the app</h2>
          <div className="apk-shots -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
            {shots.map((src, i) => (
              <img key={src + i} src={src} alt={`App screenshot ${i + 1}`} loading={i < 2 ? "eager" : "lazy"}
                className="aspect-[9/19.5] w-[46%] shrink-0 snap-start rounded-lg border border-border bg-muted object-cover" />
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-extrabold">Why use the app</h2>
          <ul className="divide-y divide-border">
            {features.map((f, i) => {
              const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length];
              return (
                <li key={f + i} className="flex items-center gap-3 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon size={19} /></span>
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
          <p className="mt-4 flex items-start gap-2 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
            <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-primary" />
            Your account, coins, Premium and watch history stay the same — just sign in inside the app.
          </p>
        </section>

        {cfg.telegramUrl && (
          <Button asChild variant="outline" className="mt-6 h-12 w-full"><a href={cfg.telegramUrl} target="_blank" rel="noopener noreferrer">
            <Send size={17} className="text-primary" /> Join our Telegram for help
          </a></Button>
        )}

        <p className="mt-8 text-center text-[11px] text-muted-foreground">© {siteName}</p>
      </div>

      {/* Sticky download bar */}
      <div className="apk-sticky fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/90 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center gap-4"><div className="hidden min-w-0 sm:block"><p className="text-xs font-bold">{siteName}</p><p className="break-all text-xs text-muted-foreground">{version}</p></div><div className="min-w-0 flex-1"><DownloadButton className="h-12 text-[15px]" /></div></div>
      </div>
    </main>
  );
}
