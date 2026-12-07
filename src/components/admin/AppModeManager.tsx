import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Globe, Smartphone, Save, Rocket, XCircle, ExternalLink, Loader2, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { db, ref, update } from "@/lib/firebase";
import { fastValue } from "@/lib/fastValue";
import { APP_MODE_PATH, APP_PAGE_PATH, normalizeAppMode, type AppModeConfig } from "@/lib/appMode";
import { publishVersionUpdate, closeVersionUpdate, subscribeToVersionUpdate } from "@/lib/appUpdateAdmin";
import InstalledApps from "@/components/admin/InstalledApps";
import { releaseVersion } from "@/lib/appVersions";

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
  const [form, setForm] = useState({ version: "", title: "New update available", changelog: "", downloadUrl: "" });
  useEffect(() => fastValue(APP_MODE_PATH, v => {
    const n = normalizeAppMode(v); setCfg(n); setDraftPage(d => d ?? n);
  }), []);
  useEffect(() => subscribeToVersionUpdate(setLive), []);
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
  const active = !!live && live.active === true && !!live.version;
  const loading = (key: string, icon: ReactNode) => busy === key ? <Loader2 className="animate-spin" /> : icon;

  return <div className="release-console text-foreground">
    <header className="flex items-center justify-between gap-3 pb-5">
      <div className="flex min-w-0 items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Smartphone size={22} /></span><div><p className="text-xs font-semibold text-muted-foreground">ANDROID</p><h2 className="text-xl font-bold">App control</h2></div></div>
      <Button asChild size="icon" variant="outline" title="Preview app page"><a href={APP_PAGE_PATH} target="_blank" rel="noopener noreferrer" aria-label="Preview app page"><ArrowUpRight /></a></Button>
    </header>
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Website mode">
      {([["website", "Website", Globe], ["apk", "APK mode", Smartphone]] as const).map(([m, label, Icon]) => <Button key={m} variant="outline" disabled={!cfg || !!busy} aria-pressed={cfg?.mode === m} onClick={() => setMode(m)} className={`h-12 justify-start px-3 ${cfg?.mode === m ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground"}`}><Icon />{label}{cfg?.mode === m && <span className="ml-auto h-2 w-2 rounded-full bg-primary" />}</Button>)}
    </div>
    {cfg?.mode === "apk" && <p className="mt-3 text-xs text-muted-foreground">Website stays open. Movies and most series episodes now show "Go to App" (about 20% of each series stays free; series with 4 or fewer episodes are fully locked).</p>}
    <section id="release-panel-page" aria-label="Website app page" className="mt-6 space-y-4 border-t border-border py-5">
      <div className="flex items-center justify-between"><h3 className="text-base font-bold">Website · App download page</h3><Button asChild variant="link" size="sm"><a href={APP_PAGE_PATH} target="_blank" rel="noopener noreferrer">Preview<ExternalLink /></a></Button></div>
      <Field label="APK download link" id="page-url"><input id="page-url" className={input} type="url" placeholder="https://" {...pf("downloadUrl")} /></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="Version" id="page-version"><input id="page-version" className={input} type="text" placeholder="1.7.3" {...pf("versionName")} /></Field><Field label="File size" id="page-size"><input id="page-size" className={input} placeholder="16 MB" {...pf("apkSizeLabel")} /></Field></div>
      <Field label="Headline" id="page-headline"><input id="page-headline" className={input} {...pf("headline")} /></Field>
      <Field label="Description" id="page-description"><textarea id="page-description" className={input} rows={3} {...pf("description")} /></Field>
      <Field label="Features" id="page-features"><textarea id="page-features" className={input} rows={4} {...pf("features")} /></Field>
      <Field label="Screenshot links" id="page-shots"><textarea id="page-shots" className={input} rows={3} {...pf("screenshots")} /></Field>
      <Field label="Telegram help link" id="page-telegram"><input id="page-telegram" className={input} type="url" placeholder="https://t.me/" {...pf("telegramUrl")} /></Field>
      <Button className="h-12 w-full" disabled={!draftPage || !!busy} onClick={savePage}>{loading("page", <Save />)}Save app page</Button>
    </section>
    <section className="mt-2 rounded-xl border border-primary/30 bg-card p-4" aria-labelledby="app-update-settings">
      <div className="flex items-center gap-3 border-b border-border pb-4"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><Smartphone size={20} /></span><div><p className="text-xs font-semibold text-muted-foreground">ANDROID APP ONLY</p><h2 id="app-update-settings" className="text-lg font-bold">App Update Settings</h2></div></div>
      <InstalledApps publishedName={active ? String(live?.version || "") : ""} />
      <section className="py-5">
        <div className="mb-4 flex items-center justify-between"><h3 className="text-base font-bold">Send Version Update</h3><Rocket size={18} className="text-primary" /></div>
        <form className="space-y-4" onSubmit={e => {
          e.preventDefault(); void run("pub", () => publishVersionUpdate({ ...form, force: true }), "Update sent");
        }}>
          <Field label="Version" id="new-version"><input id="new-version" className={input} type="text" inputMode="decimal" placeholder="1.7.5" autoComplete="off" {...ff("version")} required /></Field>
          <Field label="Update title" id="update-title"><input id="update-title" className={input} {...ff("title")} /></Field>
          <Field label="What's new" id="update-changelog"><textarea id="update-changelog" rows={4} className={input} {...ff("changelog")} /></Field>
          <Field label="APK link (optional)" id="update-url"><input id="update-url" type="url" className={input} placeholder="https://" {...ff("downloadUrl")} /></Field>
          <Button type="submit" disabled={!!busy} className="h-12 w-full">{loading("pub", <Rocket />)}Send Update</Button>
        </form>
        <Button variant="outline" className="mt-3 h-11 w-full text-destructive" disabled={!!busy || !active} onClick={() => void run("close", closeVersionUpdate, "Update message stopped")}>{loading("close", <XCircle />)}Stop / Close Update</Button>
        <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground"><span className={`h-2 w-2 rounded-full ${active ? "bg-primary" : "bg-muted-foreground"}`} />Current live version: <b className="tabular-nums text-foreground">{active ? `v${String(live?.version)}` : "None (stopped)"}</b></p>
      </section>
    </section>
  </div>;
}
