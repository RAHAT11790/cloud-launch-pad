import { useEffect, useRef, useState } from "react";
import { db, ref, onValue, set, update } from "@/lib/firebase";
import { isHttpAdUrl } from "@/lib/adsterraAds";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Clock, Link2, Loader2, Radio, Save, ShieldCheck, Zap } from "lucide-react";

interface Props { glassCard: string; inputClass: string; btnPrimary: string }
type Settings = { vpEnabled: boolean; popunder: string; directLink: string; socialLink: string; cooldownSec: number };
const CACHE_KEY = "rs_admin_adsterra_cache_v1";
const defaults: Settings = { vpEnabled: true, popunder: "", directLink: "", socialLink: "", cooldownSec: 50 };
function initialSettings(): Settings {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") }; } catch { return defaults; }
}

export default function AdsterraConfig(_props: Props) {
  const [settings, setSettings] = useState(initialSettings);
  const [gate, setGate] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingGate, setSavingGate] = useState(false);
  const dirty = useRef(false);
  useEffect(() => {
    const ads = onValue(ref(db, "settings/adsterra"), snap => {
      const v = snap.val() || {};
      const gap = Number(v.refreshIntervalSec);
      const next: Settings = {
        vpEnabled: v.enabled !== false,
        popunder: v.popunder || "",
        directLink: v.directLink || "",
        socialLink: v.streamLink || v.socialLink || v.pushNotification || "",
        cooldownSec: Number.isFinite(gap) && gap >= 10 ? gap : 50,
      };
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(next)); } catch {}
      if (!dirty.current) setSettings(next);
    });
    const blocker = onValue(ref(db, "settings/adBlockGate/enabled"), snap => setGate(snap.val() !== false));
    return () => { ads(); blocker(); };
  }, []);
  const edit = (patch: Partial<Settings>) => {
    dirty.current = true;
    setSettings(current => ({ ...current, ...patch }));
  };
  const save = async () => {
    const direct = settings.directLink.trim();
    if (direct && !isHttpAdUrl(direct)) { toast.error("Direct Link must be an HTTP or HTTPS URL, not a script."); return; }
    setSaving(true);
    try {
      const gap = Math.max(10, Math.min(3600, Number(settings.cooldownSec) || 50));
      await update(ref(db, "settings/adsterra"), {
        enabled: settings.vpEnabled, popunder: settings.popunder.trim(), directLink: direct,
        streamLink: settings.socialLink.trim(), socialLink: settings.socialLink.trim(),
        pushNotification: settings.socialLink.trim(), socialBar: settings.socialLink.trim(),
        minGapSec: gap, refreshIntervalSec: gap,
      });
      dirty.current = false;
      setSettings(current => ({ ...current, cooldownSec: gap }));
      toast.success("Video Player ads saved");
    } catch { toast.error("Save failed — your changes have not been saved."); }
    finally { setSaving(false); }
  };
  const toggleGate = async (next: boolean) => {
    setSavingGate(true);
    try { await set(ref(db, "settings/adBlockGate/enabled"), next); setGate(next); toast.success(next ? "Ad-blocker detection ON" : "Ad-blocker detection OFF"); }
    catch { toast.error("Save failed"); }
    finally { setSavingGate(false); }
  };
  const fields = [
    { key: "popunder" as const, name: "One-Click Popunder", Icon: Zap, placeholder: 'https://… or <script src="https://…"></script>', rows: 3 },
    { key: "directLink" as const, name: "Direct Link / Smartlink", Icon: Link2, placeholder: "https://…", rows: 2 },
    { key: "socialLink" as const, name: "Social Bar / In-Page Push", Icon: Radio, placeholder: '<script src="https://…"></script>', rows: 3 },
  ];
  return (
    <div className="dark min-w-0 space-y-6 text-foreground">
      <section className="flex items-center justify-between gap-4 border-y border-border py-4">
        <label htmlFor="ad-blocker-switch" className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="h-4 w-4 text-primary" /> Ad-Blocker Detection</label>
        <Switch id="ad-blocker-switch" checked={gate} disabled={savingGate} onCheckedChange={toggleGate} />
      </section>
      <section className="min-w-0 space-y-4">
        <header className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">Video Player Ads</h3>
          <Switch aria-label="Video Player Ads" checked={settings.vpEnabled} onCheckedChange={next => edit({ vpEnabled: next })} />
        </header>
        {fields.map(({ key, name, Icon, placeholder, rows }) => (
          <div key={key} className="min-w-0 space-y-2">
            <label htmlFor={`ad-${key}`} className="flex items-center gap-2 text-xs font-medium"><Icon className="h-4 w-4 text-primary" />{name}</label>
            <Textarea id={`ad-${key}`} value={settings[key]} onChange={e => edit({ [key]: e.target.value })} rows={rows} placeholder={placeholder} spellCheck={false} className="resize-y break-all font-mono text-xs leading-relaxed" />
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
          <label htmlFor="ad-gap" className="flex items-center gap-2 text-xs font-medium"><Clock className="h-4 w-4 text-primary" /> Ad Cool-down (seconds)</label>
          <input id="ad-gap" type="number" min={10} max={3600} value={settings.cooldownSec} onChange={e => edit({ cooldownSec: Number(e.target.value) })} className="h-10 w-24 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </div>
        <Button onClick={save} disabled={saving} className="w-full">{saving ? <Loader2 className="animate-spin" /> : <Save />} {saving ? "Saving…" : "Save Video Player Ads"}</Button>
      </section>
    </div>
  );
}
