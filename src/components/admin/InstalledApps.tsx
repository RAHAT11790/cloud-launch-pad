import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Smartphone } from "lucide-react";
import { db, ref, onValue } from "@/lib/firebase";
import { compareReleaseVersions } from "@/lib/appVersions";

/** Live list of installed Android apps, read from the tokens the APK writes to `fcmTokens`. */
type Row = { id: string; version: string; updatedAt: number };

const safeCompare = (a: string, b: string) => { try { return compareReleaseVersions(a, b); } catch { return 0; } };

export default function InstalledApps({ publishedCode, publishedName }: { publishedCode: number; publishedName: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => onValue(ref(db, "fcmTokens"), snap => {
    const v = (snap.val() || {}) as Record<string, { appVersion?: string; platform?: string; updatedAt?: number }>;
    setRows(Object.entries(v).filter(([, r]) => r && (r.platform || "android") === "android")
      .map(([id, r]) => ({ id: id.replace(/,/g, "."), version: String(r.appVersion || "?"), updatedAt: Number(r.updatedAt) || 0 }))
      .sort((a, b) => b.updatedAt - a.updatedAt));
  }, () => setRows([])), []);
  const groups = useMemo(() => {
    const m = new Map<string, number>();
    (rows || []).forEach(r => m.set(r.version, (m.get(r.version) || 0) + 1));
    return [...m.entries()].sort((a, b) => safeCompare(b[0], a[0]));
  }, [rows]);
  const older = publishedName ? (rows || []).filter(r => r.version !== "?" && safeCompare(r.version, publishedName) < 0).length : 0;
  return <div className="border-b border-border py-4">
    <div className="mb-3 flex items-center justify-between"><h3 className="text-base font-bold">Installed apps</h3><span className="text-xs text-muted-foreground">{rows ? `${rows.length} devices` : "Loading…"}</span></div>
    {groups.length > 0 ? <div className="flex flex-wrap gap-2">{groups.map(([ver, n]) => <span key={ver} className="rounded-md border border-border bg-muted/40 px-2.5 py-1 text-sm tabular-nums"><b>v{ver}</b> · {n}</span>)}</div>
      : rows && <p className="text-sm text-muted-foreground">No app has connected yet.</p>}
    {publishedName && rows && rows.length > 0 && <p className="mt-3 text-xs text-muted-foreground">{older} device(s) older than v{publishedName} will see the update popup.</p>}
    {publishedCode > 0 && publishedCode < 10 && <p className="mt-3 flex gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive"><AlertTriangle size={16} className="shrink-0" />Published build code is {publishedCode}. The app shows the popup only when this number is higher than the installed APK's versionCode (base/apktool.yml). Publish again with the new APK's real versionCode.</p>}
    {rows && rows.slice(0, 5).map(r => <div key={r.id} className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Smartphone size={14} /><span className="min-w-0 flex-1 truncate">{r.id}</span><span className="tabular-nums">v{r.version}</span></div>)}
  </div>;
}
