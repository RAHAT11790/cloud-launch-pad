import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Globe, Smartphone, Save, Rocket, XCircle, Power, ExternalLink, RefreshCw, Loader2, Package, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { db, ref, update } from "@/lib/firebase";
import { fastValue } from "@/lib/fastValue";
import { APP_MODE_PATH, APP_PAGE_PATH, normalizeAppMode, type AppModeConfig } from "@/lib/appMode";
import { publishAppUpdate, setCurrentVersion, closeAppUpdate, disableAppUpdate, subscribeToAppUpdate, APP_UPDATE_PATH } from "@/lib/appUpdateAdmin";
import { currentReleaseName, releaseVersion } from "@/lib/appVersions";

interface Props { glassCard: string; inputClass: string; btnPrimary: string }
function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return <div className="min-w-0 space-y-2"><label htmlFor={id} className="block text-xs font-semibold text-muted-foreground">{label}</label>{children}</div>;
}
const input = "release-input";

export default function AppModeManager(_props: Props) {
  const [cfg, setCfg] = useState<AppModeConfig | null>(null);
  const [draftPage, setDraftPage] = useState<AppModeConfig | null>(null);
  const [live, setLive] = useState<Record<string, unknown> | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<"update" | "page">("update");
  const [currentName, setCurrentName] = useState("");
  const [currentCode, setCurrentCode] = useState("");
  const [form, setForm] = useState({ title: "New update available", changelog: "", versionCode: "", versionName: "", downloadUrl: "", sha256: "", apkSize: "" });
  useEffect(() => fastValue(APP_MODE_PATH, v => {
    const n = normalizeAppMode(v); setCfg(n); setDraftPage(d => d ?? n);
  }), []);
  useEffect(() => subscribeToAppUpdate(v => {
    setLive(v);
    setCurrentName(c => c || currentReleaseName(v));
    if (v?.currentVersionCode) setCurrentCode(c => c || String(v.currentVersionCode));
  }), []);
  const run = async (key: string, fn: () => Promise<void>, ok: string) => {
    if (busy) return;
    setBusy(key);
    try { await fn(); toast.success(ok); }
    catch (e: unknown) { toast.error(e instanceof Error ? e.message : "Could not save. Please try again."); }
    finally { setBusy(null); }
  };
  const setMode = (mode: "website" | "apk") => {
    if (!cfg || cfg.mode === mode) return;
    if (mode === "apk" && !(cfg.downloadUrl || live?.downloadUrl)) { toast.error("Save an APK download link first."); return; }
    void run("mode", () => update(ref(db, APP_MODE_PATH), { mode, updatedAt: Date.now() }), mode === "apk" ? "APK mode enabled" : "Website mode enabled");
  };
  const savePage = () => {
    if (!draftPage) return;
    void run("page", async () => {
      const url = draftPage.downloadUrl.trim();
      if (url && !/^https?:\/\//i.test(url)) throw new Error("Download link must start with http:// or https://");
      const name = draftPage.versionName.trim() ? releaseVersion(draftPage.versionName) : "";
      const { mode: _m, updatedAt: _u, ...rest } = draftPage;
      await update(ref(db, APP_MODE_PATH), { ...rest, versionName: name, downloadUrl: url, updatedAt: Date.now() });
    }, "App page saved");
  };
  const pf = (k: keyof AppModeConfig) => ({ value: String(draftPage?.[k] ?? ""), onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraftPage(d => d ? { ...d, [k]: e.target.value } : d) });
  const ff = (k: keyof typeof form) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [k]: e.target.value })) });
  const active = !!live && live.active !== false;
  const loading = (key: string, icon: ReactNode) => busy === key ? <Loader2 className="animate-spin" /> : icon;

  return <div className="release-console text-foreground">
    <header className="flex items-center justify-between gap-3 pb-5">
      <div className="flex min-w-0 items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Smartphone size={22} /></span><div><p className="text-xs font-semibold text-muted-foreground">ANDROID</p><h2 className="text-xl font-bold">App control</h2></div></div>
      <Button asChild size="icon" variant="outline" title="Preview app page"><a href={APP_PAGE_PATH} target="_blank" rel="noopener noreferrer" aria-label="Preview app page"><ArrowUpRight /></a></Button>
    </header>
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Website mode">
      {([["website", "Website", Globe], ["apk", "APK mode", Smartphone]] as const).map(([m, label, Icon]) => <Button key={m} variant="outline" disabled={!cfg || !!busy} aria-pressed={cfg?.mode === m} onClick={() => setMode(m)} className={`h-12 justify-start px-3 ${cfg?.mode === m ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground"}`}><Icon />{label}{cfg?.mode === m && <span className="ml-auto h-2 w-2 rounded-full bg-primary" />}</Button>)}
    </div>
    {cfg?.mode === "apk" && <p className="mt-3 text-xs text-muted-foreground">App download page is live. Admin access stays open.</p>}
    <div className="mt-6 flex border-b border-border" role="tablist" aria-label="App settings">
      {([["update", "Updates", RefreshCw], ["page", "App page", Package]] as const).map(([key, text, Icon]) => <Button key={key} id={`release-tab-${key}`} role="tab" aria-controls={`release-panel-${key}`} aria-selected={tab === key} variant="ghost" onClick={() => setTab(key)} className={`h-12 flex-1 rounded-none border-b-2 ${tab === key ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}><Icon />{text}</Button>)}
    </div>
    {tab === "update" ? <div id="release-panel-update" role="tabpanel" aria-labelledby="release-tab-update">
      <div className="grid grid-cols-2 gap-4 border-b border-border py-5">
        <div><p className="text-xs text-muted-foreground">Current version</p><p className="mt-1 break-all text-xl font-bold tabular-nums">{currentReleaseName(live) || "Not set"}</p></div>
        <div><p className="text-xs text-muted-foreground">Latest release</p><p className="mt-1 break-all text-xl font-bold tabular-nums">{String(live?.versionName || "Not published")}</p></div>
        <p className="col-span-2 flex items-center gap-2 text-xs text-muted-foreground"><span className={`h-2 w-2 rounded-full ${active ? "bg-primary" : "bg-muted-foreground"}`} />{active ? "Update system enabled" : "Update system inactive"}</p>
      </div>
      <section className="border-b border-border py-5">
        <h3 className="mb-4 text-base font-bold">Current version</h3>
        <form onSubmit={e => { e.preventDefault(); void run("cur", () => setCurrentVersion(currentName, currentCode), "Current version saved"); }} className="space-y-4">
          <Field label="Current release version" id="current-release"><input id="current-release" className={input} type="text" inputMode="text" placeholder="1.7.3" autoComplete="off" value={currentName} onChange={e => setCurrentName(e.target.value)} required /></Field>
          <details className="release-details"><summary>Android build code{currentCode ? ` · ${currentCode}` : ""}</summary><div className="pt-3"><Field label="Current APK build code (versionCode)" id="current-build"><input id="current-build" className={input} type="text" inputMode="numeric" value={currentCode} onChange={e => setCurrentCode(e.target.value)} /></Field></div></details>
          <Button type="submit" disabled={!!busy} className="h-11 w-full">{loading("cur", <Save />)}Save current version</Button>
        </form>
      </section>
      <section className="py-5">
        <div className="mb-4 flex items-center justify-between"><h3 className="text-base font-bold">Publish new update</h3><Rocket size={18} className="text-primary" /></div>
        <form className="space-y-4" onSubmit={e => {
          e.preventDefault(); void run("pub", () => publishAppUpdate({ ...form, downloadUrl: form.downloadUrl.trim(), apkSize: Number(form.apkSize) || 0, force: true }), "Update published");
        }}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Release version" id="new-release"><input id="new-release" className={input} type="text" inputMode="text" placeholder="1.7.3" {...ff("versionName")} required /></Field>
            <Field label="APK build code" id="new-build"><input id="new-build" className={input} type="text" inputMode="numeric" placeholder="versionCode" {...ff("versionCode")} required /></Field>
          </div>
          <Field label="Update title" id="update-title"><input id="update-title" className={input} {...ff("title")} required /></Field>
          <Field label="What's new" id="update-changelog"><textarea id="update-changelog" rows={4} className={input} {...ff("changelog")} /></Field>
          <Field label="APK download link" id="update-url"><input id="update-url" type="url" className={input} placeholder="https://" {...ff("downloadUrl")} required /></Field>
          <details className="release-details"><summary>File details</summary><div className="space-y-4 pt-3"><Field label="SHA-256 (optional)" id="update-hash"><input id="update-hash" className={input} {...ff("sha256")} /></Field><Field label="Size in bytes (optional)" id="update-size"><input id="update-size" className={input} inputMode="numeric" {...ff("apkSize")} /></Field></div></details>
          <Button type="submit" disabled={!!busy} className="h-12 w-full">{loading("pub", <Rocket />)}Publish update</Button>
        </form>
        <div className="mt-4 grid grid-cols-2 gap-2"><Button variant="outline" className="h-11" disabled={!!busy || !live?.versionCode} onClick={() => void run("close", closeAppUpdate, "Update closed")}>{loading("close", <XCircle />)}Close update</Button><Button variant="outline" className="h-11 text-destructive" disabled={!!busy || !active} onClick={() => void run("off", disableAppUpdate, "Update system disabled")}>{loading("off", <Power />)}Disable</Button></div>
        {!active && live && <Button variant="secondary" className="mt-3 h-11 w-full" disabled={!!busy} onClick={() => void run("on", () => update(ref(db, APP_UPDATE_PATH), { active: true }), "Update system enabled")}><RefreshCw />Enable updates</Button>}
      </section>
    </div> : <section id="release-panel-page" role="tabpanel" aria-labelledby="release-tab-page" className="space-y-4 py-5">
      <div className="flex items-center justify-between"><h3 className="text-base font-bold">App download page</h3><Button asChild variant="link" size="sm"><a href={APP_PAGE_PATH} target="_blank" rel="noopener noreferrer">Preview<ExternalLink /></a></Button></div>
      <Field label="APK download link" id="page-url"><input id="page-url" className={input} type="url" placeholder="https://" {...pf("downloadUrl")} /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="Version" id="page-version"><input id="page-version" className={input} type="text" placeholder="1.7.3" {...pf("versionName")} /></Field><Field label="File size" id="page-size"><input id="page-size" className={input} placeholder="16 MB" {...pf("apkSizeLabel")} /></Field></div>
      <Field label="Headline" id="page-headline"><input id="page-headline" className={input} {...pf("headline")} /></Field>
      <Field label="Description" id="page-description"><textarea id="page-description" className={input} rows={3} {...pf("description")} /></Field>
      <Field label="Features" id="page-features"><textarea id="page-features" className={input} rows={4} {...pf("features")} /></Field>
      <Field label="Screenshot links" id="page-shots"><textarea id="page-shots" className={input} rows={3} {...pf("screenshots")} /></Field>
      <Field label="Telegram help link" id="page-telegram"><input id="page-telegram" className={input} type="url" placeholder="https://t.me/" {...pf("telegramUrl")} /></Field>
      <Button className="h-12 w-full" disabled={!draftPage || !!busy} onClick={savePage}>{loading("page", <Save />)}Save app page</Button>
    </section>}
  </div>;
}
