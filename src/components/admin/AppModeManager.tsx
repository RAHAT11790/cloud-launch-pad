// APK Mode — Website/APK switch, download page content and in-app update publishing.
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Globe, Smartphone, Save, Rocket, XCircle, Power, ExternalLink, RefreshCw } from "lucide-react";
import { db, ref, update } from "@/lib/firebase";
import { fastValue } from "@/lib/fastValue";
import { APP_MODE_PATH, APP_PAGE_PATH, normalizeAppMode, type AppModeConfig } from "@/lib/appMode";
import { publishAppUpdate, setCurrentVersion, closeAppUpdate, disableAppUpdate, subscribeToAppUpdate } from "@/lib/appUpdateAdmin";

interface Props { glassCard: string; inputClass: string; btnPrimary: string }

type Live = Record<string, unknown> | null;

export default function AppModeManager({ glassCard, inputClass, btnPrimary }: Props) {
  const [cfg, setCfg] = useState<AppModeConfig | null>(null);
  const [draftPage, setDraftPage] = useState<AppModeConfig | null>(null);
  const [live, setLive] = useState<Live>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [currentCode, setCurrentCode] = useState("");
  const [form, setForm] = useState({ title: "New update available", changelog: "", versionCode: "", versionName: "", downloadUrl: "", sha256: "", apkSize: "" });

  useEffect(() => fastValue(APP_MODE_PATH, (v) => {
    const n = normalizeAppMode(v);
    setCfg(n);
    setDraftPage((d) => d ?? n);
  }), []);
  useEffect(() => subscribeToAppUpdate((v) => {
    setLive(v);
    if (v && v.currentVersionCode != null) setCurrentCode((c) => c || String(v.currentVersionCode));
  }), []);

  const run = async (key: string, fn: () => Promise<void>, ok: string) => {
    setBusy(key);
    try { await fn(); toast.success(ok); }
    catch (e: any) { toast.error(e?.message || "Failed"); }
    finally { setBusy(null); }
  };

  const setMode = (mode: "website" | "apk") => {
    if (!cfg || cfg.mode === mode) return;
    if (mode === "apk" && !(draftPage?.downloadUrl || live?.downloadUrl)) {
      toast.error("Add the APK download link first (Download page section below).");
      return;
    }
    void run("mode", () => update(ref(db, APP_MODE_PATH), { mode, updatedAt: Date.now() }),
      mode === "apk" ? "APK mode ON — all users now go to the app page" : "Website mode ON — site works normally");
  };

  const savePage = () => {
    if (!draftPage) return;
    const url = draftPage.downloadUrl.trim();
    if (url && !/^https?:\/\//i.test(url)) { toast.error("Download link must start with http:// or https://"); return; }
    const { mode: _m, updatedAt: _u, ...rest } = draftPage;
    void run("page", () => update(ref(db, APP_MODE_PATH), { ...rest, downloadUrl: url, updatedAt: Date.now() }), "Download page saved");
  };

  const pf = (k: keyof AppModeConfig) => ({
    value: String(draftPage?.[k] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraftPage((d) => (d ? { ...d, [k]: e.target.value } : d)),
  });
  const ff = (k: keyof typeof form) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value })) });

  const liveCode = Number(live?.versionCode) || 0;
  const liveBase = Number(live?.currentVersionCode) || 0;
  const liveActive = live?.active !== false && !!live;
  const isApk = cfg?.mode === "apk";
  const label = "text-[10px] text-zinc-400 block mb-1";

  return (
    <div className="space-y-4">
      {/* Mode switch */}
      <div className={`${glassCard} p-4`}>
        <h2 className="text-base font-bold">APK Mode</h2>
        <p className="mb-3 text-[11px] text-zinc-400">Website mode = site works as now. APK mode = every user page opens the app download page (admin panel stays open).</p>
        <div className="grid grid-cols-2 gap-2">
          {([["website", "Website mode", Globe], ["apk", "APK mode", Smartphone]] as const).map(([m, t, Icon]) => {
            const on = cfg?.mode === m;
            return (
              <button key={m} type="button" disabled={!cfg || busy === "mode"} onClick={() => setMode(m)}
                className={`flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-xl border text-sm font-bold transition-colors ${on ? (m === "apk" ? "border-amber-400 bg-amber-500/15 text-amber-300" : "border-emerald-400 bg-emerald-500/15 text-emerald-300") : "border-white/10 bg-white/5 text-zinc-300"}`}>
                <Icon size={20} />{t}{on && <span className="text-[10px] font-semibold opacity-80">● ON</span>}
              </button>
            );
          })}
        </div>
        <a href={APP_PAGE_PATH} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
          <ExternalLink size={13} /> Preview the app page
        </a>
        {isApk && <p className="mt-2 rounded-lg bg-amber-500/10 p-2 text-[11px] text-amber-200">APK mode is live. Users cannot open the website until you switch back.</p>}
      </div>

      {/* Download page content */}
      <div className={`${glassCard} p-4 space-y-3`}>
        <h3 className="text-sm font-bold text-white">Download page</h3>
        <div><label className={label}>APK download link</label><input className={inputClass} placeholder="https://…/RS-ANIME-03.apk" {...pf("downloadUrl")} /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={label}>Version shown</label><input className={inputClass} placeholder="1.7.5" {...pf("versionName")} /></div>
          <div><label className={label}>Size shown</label><input className={inputClass} placeholder="16 MB" {...pf("apkSizeLabel")} /></div>
        </div>
        <div><label className={label}>Headline</label><input className={inputClass} {...pf("headline")} /></div>
        <div><label className={label}>Description</label><textarea rows={3} className={inputClass} {...pf("description")} /></div>
        <div><label className={label}>Features (one per line — empty = built-in list)</label><textarea rows={4} className={inputClass} {...pf("features")} /></div>
        <div><label className={label}>Screenshot image links (one per line — empty = built-in app screenshots)</label><textarea rows={3} className={inputClass} {...pf("screenshots")} /></div>
        <div><label className={label}>Telegram help link (optional)</label><input className={inputClass} placeholder="https://t.me/…" {...pf("telegramUrl")} /></div>
        <button type="button" className={`${btnPrimary} w-full gap-2`} disabled={!draftPage || busy === "page"} onClick={savePage}><Save size={16} /> Save download page</button>
      </div>

      {/* Live update status */}
      <div className={`${glassCard} p-4`}>
        <h3 className="mb-2 text-sm font-bold text-white">In-app update — live status</h3>
        {live ? (
          <dl className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-white/5 p-2"><dt className="text-[10px] text-zinc-400">Published</dt><dd className="text-sm font-bold">{liveCode || "—"} <span className="text-[10px] text-zinc-400">{String(live.versionName || "")}</span></dd></div>
            <div className="rounded-lg bg-white/5 p-2"><dt className="text-[10px] text-zinc-400">Current live</dt><dd className="text-sm font-bold">{liveBase || "—"}</dd></div>
            <div className="rounded-lg bg-white/5 p-2"><dt className="text-[10px] text-zinc-400">System</dt><dd className={`text-sm font-bold ${liveActive ? "text-emerald-300" : "text-zinc-400"}`}>{liveActive ? "On" : "Off"}</dd></div>
          </dl>
        ) : <p className="text-[11px] text-zinc-400">No update published yet.</p>}
      </div>

      {/* Current version */}
      <div className={`${glassCard} p-4 space-y-2`}>
        <h3 className="text-sm font-bold text-white">Current version</h3>
        <p className="text-[11px] text-zinc-400">To stop a broken update, set this to the published version number and save — the popup closes.</p>
        <div className="flex gap-2">
          <input type="number" inputMode="numeric" className={inputClass} placeholder="17" value={currentCode} onChange={(e) => setCurrentCode(e.target.value)} />
          <button type="button" className={`${btnPrimary} shrink-0 gap-1.5`} disabled={busy === "cur"} onClick={() => run("cur", () => setCurrentVersion(Number(currentCode)), "Current version saved")}><Save size={15} /> Save</button>
        </div>
      </div>

      {/* Publish */}
      <div className={`${glassCard} p-4 space-y-3`}>
        <h3 className="text-sm font-bold text-white">Publish new update</h3>
        <div><label className={label}>Title</label><input className={inputClass} {...ff("title")} /></div>
        <div><label className={label}>Description / changelog</label><textarea rows={4} className={inputClass} placeholder={"• download fix\n• new player"} {...ff("changelog")} /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={label}>Version number (versionCode)</label><input type="number" inputMode="numeric" className={inputClass} placeholder="17" {...ff("versionCode")} /></div>
          <div><label className={label}>Version name</label><input className={inputClass} placeholder="1.7.5" {...ff("versionName")} /></div>
        </div>
        <div><label className={label}>APK download link</label><input className={inputClass} placeholder="https://…/RS-ANIME-03-1.7.5.apk" {...ff("downloadUrl")} /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={label}>SHA-256 (optional)</label><input className={inputClass} {...ff("sha256")} /></div>
          <div><label className={label}>Size in bytes (optional)</label><input type="number" inputMode="numeric" className={inputClass} {...ff("apkSize")} /></div>
        </div>
        {liveCode > 0 && Number(form.versionCode) > 0 && Number(form.versionCode) <= liveCode && (
          <p className="text-[11px] text-amber-300">Version number must be higher than the published {liveCode}.</p>
        )}
        <button type="button" className={`${btnPrimary} w-full gap-2`} disabled={busy === "pub"} onClick={() => {
          if (liveCode > 0 && Number(form.versionCode) <= liveCode) { toast.error(`Version number must be higher than ${liveCode}`); return; }
          void run("pub", () => publishAppUpdate({
            title: form.title, changelog: form.changelog, versionCode: Number(form.versionCode), versionName: form.versionName,
            downloadUrl: form.downloadUrl.trim(), sha256: form.sha256.trim(), apkSize: Number(form.apkSize) || 0, force: true,
          }), "Update published to every installed app");
        }}><Rocket size={16} /> Publish</button>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 text-sm font-semibold text-zinc-200" disabled={busy === "close"}
            onClick={() => run("close", closeAppUpdate, "Update closed")}><XCircle size={15} /> Close update</button>
          <button type="button" className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 text-sm font-semibold text-red-300" disabled={busy === "off" || !liveActive}
            onClick={() => run("off", disableAppUpdate, "Update system turned off")}><Power size={15} /> Disable</button>
        </div>
        {!liveActive && live && (
          <button type="button" className="inline-flex w-full min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-semibold text-emerald-300"
            onClick={() => run("on", () => update(ref(db, "settings/appUpdate"), { active: true }), "Update system turned on")}><RefreshCw size={14} /> Turn update system back on</button>
        )}
      </div>
    </div>
  );
}
