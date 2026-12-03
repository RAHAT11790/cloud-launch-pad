import { useEffect, useState } from "react";
import { db, ref, onValue, set } from "@/lib/firebase";
import { toast } from "sonner";
import { Zap, Film, Save, Timer } from "lucide-react";
import { extractVastTagUrl, normalizeAdcash } from "@/lib/adsterraAds";

interface Props { inputClass: string; btnPrimary: string; }

/** Adcash — second ad network, video player only (settings/adcash). */
const AdcashConfig = ({ inputClass, btnPrimary }: Props) => {
  const [enabled, setEnabled] = useState(true);
  const [videoTag, setVideoTag] = useState("");
  const [gapMin, setGapMin] = useState("2");
  const [popunder, setPopunder] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => onValue(ref(db, "settings/adcash"), (snap) => {
    const v = normalizeAdcash(snap.val());
    setEnabled(v.enabled); setVideoTag(v.videoTag); setGapMin(String(v.videoGapMin)); setPopunder(v.popunder);
  }), []);

  const save = async () => {
    const raw = videoTag.trim();
    const tag = extractVastTagUrl(raw);
    if (raw && !tag) { toast.error("Video ad: paste the Adcash VAST link (https://...)"); return; }
    const gap = Number(gapMin);
    if (!Number.isFinite(gap) || gap < 0 || gap > 240) { toast.error("Gap must be 0–240 minutes"); return; }
    setSaving(true);
    try {
      await set(ref(db, "settings/adcash"), { enabled, videoTag: tag, videoGapMin: gap, popunder: popunder.trim() });
      setVideoTag(tag);
      toast.success("Adcash ads saved");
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
            <span className="w-7 h-7 rounded-lg bg-sky-500/15 border border-sky-400/25 flex items-center justify-center">💠</span>
            <h3 className="text-sm font-bold text-white truncate">Adcash Ads</h3>
          </div>
          <p className="text-[11px] text-white/50 mt-1">Video player only. Video ad plays before the episode (like YouTube); Premium users never see it.</p>
        </div>
        <label className="inline-flex items-center gap-2 text-[11px] text-white/80 shrink-0 rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
          <input type="checkbox" className="accent-sky-500" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          {enabled ? "Enabled" : "Off"}
        </label>
      </header>

      <div className="space-y-1.5 min-w-0">
        <div className="flex items-center gap-2">
          <Film className="w-3.5 h-3.5 text-sky-300" />
          <span className="text-[11px] font-semibold text-white/85">Video ad (in-stream VAST link)</span>
        </div>
        <textarea value={videoTag} onChange={(e) => setVideoTag(e.target.value)} rows={2} className={codeArea}
          placeholder="https://youradexchange.com/video/select.php?r=..." />
        <p className="text-[10px] text-white/45">Paste the link or the whole Adcash script — only the link is kept. Empty = video ad off.</p>
      </div>

      <div className="space-y-1.5 min-w-0">
        <div className="flex items-center gap-2">
          <Timer className="w-3.5 h-3.5 text-emerald-300" />
          <span className="text-[11px] font-semibold text-white/85">Minimum gap between video ads (minutes)</span>
        </div>
        <input type="number" min={0} max={240} inputMode="numeric" value={gapMin} onChange={(e) => setGapMin(e.target.value)} className={inputClass} />
        <p className="text-[10px] text-white/45">0 = before every episode. 2 = at most one video ad every 2 minutes.</p>
      </div>

      <div className="space-y-1.5 min-w-0">
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-amber-300" />
          <span className="text-[11px] font-semibold text-white/85">Popunder script</span>
        </div>
        <textarea value={popunder} onChange={(e) => setPopunder(e.target.value)} rows={3} className={codeArea}
          placeholder={"<script>aclib.runPop({ zoneId: '...' });</script>"} />
        <p className="text-[10px] text-white/45">Used in the player when the Adsterra popunder box is empty, same cool-down as Adsterra.</p>
      </div>

      <button onClick={save} disabled={saving} className={btnPrimary + " w-full inline-flex items-center justify-center gap-1.5"}>
        <Save className="w-3.5 h-3.5" />{saving ? "Saving..." : "Save Adcash Ads"}
      </button>
    </section>
  );
};

export default AdcashConfig;
