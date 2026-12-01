import { useEffect, useState } from "react";
import { db, ref, onValue, set } from "@/lib/firebase";
import { toast } from "sonner";
import { Zap, Link2, Save } from "lucide-react";
import { normalizeAdOperator } from "@/lib/adsterraAds";

interface Props { inputClass: string; btnPrimary: string; }

/** AdOperator — second ad network, video player only (settings/adoperator). */
const AdOperatorConfig = ({ btnPrimary }: Props) => {
  const [enabled, setEnabled] = useState(true);
  const [popunder, setPopunder] = useState("");
  const [smartlink, setSmartlink] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => onValue(ref(db, "settings/adoperator"), (snap) => {
    const v = normalizeAdOperator(snap.val());
    setEnabled(v.enabled); setPopunder(v.popunder); setSmartlink(v.smartlink);
  }), []);

  const save = async () => {
    const link = smartlink.trim();
    if (link && !/^https?:\/\/\S+$/i.test(link)) { toast.error("Smartlink must be a https:// link"); return; }
    setSaving(true);
    try {
      await set(ref(db, "settings/adoperator"), { enabled, popunder: popunder.trim(), smartlink: link });
      toast.success("AdOperator ads saved");
    } catch { toast.error("Save failed"); }
    setSaving(false);
  };

  const codeArea =
    "w-full min-w-0 rounded-lg bg-black/60 border border-white/10 px-2.5 py-2 font-mono text-[11px] leading-relaxed text-emerald-100/90 placeholder:text-white/25 focus:outline-none focus:ring-1 focus:ring-sky-400/40 resize-y break-all whitespace-pre-wrap overflow-auto";

  return (
    <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#0f1e2e]/70 to-black/40 p-4 space-y-4 min-w-0 overflow-hidden">
      <header className="flex items-start justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-sky-500/15 border border-sky-400/25 flex items-center justify-center">📡</span>
            <h3 className="text-sm font-bold text-white truncate">AdOperator Ads</h3>
          </div>
          <p className="text-[11px] text-white/50 mt-1">Video player only. Fills any empty Adsterra slot; when both Direct Links are set the player takes turns between them.</p>
        </div>
        <label className="inline-flex items-center gap-2 text-[11px] text-white/80 shrink-0 rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
          <input type="checkbox" className="accent-sky-500" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          {enabled ? "Enabled" : "Off"}
        </label>
      </header>

      <div className="space-y-1.5 min-w-0">
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-amber-300" />
          <span className="text-[11px] font-semibold text-white/85">Popunder script</span>
        </div>
        <textarea value={popunder} onChange={(e) => setPopunder(e.target.value)} rows={3} className={codeArea}
          placeholder='<script src="https://.../popunder.js"></script>' />
        <p className="text-[10px] text-white/45">Used when the Adsterra popunder box is empty.</p>
      </div>

      <div className="space-y-1.5 min-w-0">
        <div className="flex items-center gap-2">
          <Link2 className="w-3.5 h-3.5 text-pink-300" />
          <span className="text-[11px] font-semibold text-white/85">Smartlink (Direct Link)</span>
        </div>
        <textarea value={smartlink} onChange={(e) => setSmartlink(e.target.value)} rows={2} className={codeArea}
          placeholder="https://..." />
        <p className="text-[10px] text-white/45">Opens on a player tap when no popunder can open (blocked or capped), same cool-down as Adsterra.</p>
      </div>

      <button onClick={save} disabled={saving} className={btnPrimary + " w-full inline-flex items-center justify-center gap-1.5"}>
        <Save className="w-3.5 h-3.5" />{saving ? "Saving..." : "Save AdOperator Ads"}
      </button>
    </section>
  );
};

export default AdOperatorConfig;
