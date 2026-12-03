import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import { PlayerGlyph } from "@/components/player/PlayerGlyph";
import { fastValue } from "@/lib/fastValue";
import { normalizeAdcash, type AdcashConfig } from "@/lib/adsterraAds";
import { loadVastAd, notePrerollShown, ping, prerollAllowed, type VastAd, type VastEvent } from "@/lib/vastAd";

interface Props {
  /** Free viewer, nothing else covering the player (ad gate, blocks, embeds). */
  eligible: boolean;
  /** Changes per episode/movie — one pre-roll chance per change. */
  adKey: string;
  mainVideo: HTMLVideoElement | null;
}

/** Without a VAST skipoffset the viewer may still skip after this long. */
const HARD_SKIP_S = 30;
const START_TIMEOUT_MS = 8000;
/** How long the episode waits at 0:00 for the ad server's answer. */
const ASK_TIMEOUT_MS = 4500;
/** Shared across player remounts (e.g. the Abyss resolver swaps players for one episode). */
let lastTried = { key: "", at: 0 };
const SAME_OPEN_MS = 60_000;

const fmt = (s: number) => {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
};

/**
 * YouTube-style pre-roll from the Adcash VAST tag (settings/adcash.videoTag).
 * Plays over the player before the episode, then hands playback back.
 * No fill / error / blocked = nothing shown and the episode is untouched.
 */
const PrerollAd = ({ eligible, adKey, mainVideo }: Props) => {
  const [cfg, setCfg] = useState<AdcashConfig | null>(null);
  const [ad, setAd] = useState<VastAd | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [dur, setDur] = useState(0);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [started, setStarted] = useState(false);
  /** Asking the ad server: the episode is held at its start, like YouTube. */
  const [asking, setAsking] = useState(false);
  const adRef = useRef<HTMLVideoElement | null>(null);
  const firedRef = useRef<Set<string>>(new Set());
  const resumeMainRef = useRef(false);
  const adOpenRef = useRef(false);
  // Latest episode element without restarting the ad request when it mounts.
  const mainRef = useRef<HTMLVideoElement | null>(mainVideo);
  mainRef.current = mainVideo;

  useEffect(() => fastValue("settings/adcash", (v) => setCfg(normalizeAdcash(v))), []);

  const fire = useCallback((ev: VastEvent, a: VastAd | null = ad) => {
    if (!a || firedRef.current.has(ev)) return;
    firedRef.current.add(ev);
    ping(a.tracking[ev], { ADPLAYHEAD: fmt(adRef.current?.currentTime || 0) });
  }, [ad]);

  const finish = useCallback((reason: "complete" | "skip" | "error") => {
    if (!adOpenRef.current) return;
    adOpenRef.current = false;
    if (reason === "skip") fire("skip");
    if (reason !== "error") fire("closeLinear");
    try { adRef.current?.pause(); } catch { /* ignore */ }
    setAd(null);
    setStarted(false);
    setElapsed(0);
    const v = mainVideo;
    if (v && resumeMainRef.current) {
      resumeMainRef.current = false;
      // The episode starts right after the ad, like YouTube.
      window.setTimeout(() => { v.play().catch(() => {}); }, 50);
    }
  }, [fire, mainVideo]);

  // One VAST request per episode open.
  useEffect(() => {
    if (!eligible || !cfg || !adKey) return;
    if (!cfg.enabled || !cfg.videoTag) return;
    if ((lastTried.key === adKey && Date.now() - lastTried.at < SAME_OPEN_MS) || adOpenRef.current) return;
    if (!prerollAllowed(cfg.videoGapMin)) return;
    lastTried = { key: adKey, at: Date.now() };
    let cancelled = false;
    setAsking(true);
    const release = () => {
      setAsking(false);
      const v = mainRef.current;
      if (v && v.paused && !adOpenRef.current) v.play().catch(() => {});
    };
    void loadVastAd(cfg.videoTag, { timeoutMs: ASK_TIMEOUT_MS }).then((found) => {
      if (cancelled) return;
      cancelled = true;
      if (!found) { release(); return; }
      // The episode was held at its start while asking (resume points included),
      // so the ad always comes first.
      const v = mainRef.current;
      setAsking(false);
      firedRef.current = new Set();
      adOpenRef.current = true;
      resumeMainRef.current = !!v;
      try { v?.pause(); } catch { /* ignore */ }
      setAd(found);
      setDur(found.duration);
    });
    return () => { if (!cancelled) { cancelled = true; release(); } };
  }, [eligible, cfg, adKey]);

  // While the ad server is answering, the episode waits at its start.
  useEffect(() => {
    if (!asking || !mainVideo) return;
    const hold = () => { try { mainVideo.pause(); } catch { /* ignore */ } };
    hold();
    mainVideo.addEventListener("play", hold);
    mainVideo.addEventListener("playing", hold);
    return () => {
      mainVideo.removeEventListener("play", hold);
      mainVideo.removeEventListener("playing", hold);
    };
  }, [asking, mainVideo]);

  // While the ad is up, the episode stays paused (remote keys, autoplay, retries).
  useEffect(() => {
    if (!ad || !mainVideo) return;
    const hold = () => { if (adOpenRef.current) { try { mainVideo.pause(); } catch { /* ignore */ } } };
    hold();
    mainVideo.addEventListener("play", hold);
    mainVideo.addEventListener("playing", hold);
    return () => {
      mainVideo.removeEventListener("play", hold);
      mainVideo.removeEventListener("playing", hold);
    };
  }, [ad, mainVideo]);

  // Player closed / became ineligible (e.g. Premium) mid-ad.
  useEffect(() => { if (!eligible && adOpenRef.current) finish("error"); }, [eligible, finish]);
  useEffect(() => () => { adOpenRef.current = false; }, []);

  // Start the ad; fall back to muted autoplay when the browser refuses sound.
  useEffect(() => {
    const el = adRef.current;
    if (!ad || !el) return;
    const startTimer = window.setTimeout(() => {
      if (!firedRef.current.has("start")) { ping(ad.errors, { ERRORCODE: 402 }); finish("error"); }
    }, START_TIMEOUT_MS);
    el.muted = false;
    el.play().catch(() => {
      el.muted = true;
      setMuted(true);
      el.play().catch(() => setPaused(true));
    });
    return () => window.clearTimeout(startTimer);
  }, [ad, finish]);

  // Leaving the tab (advertiser page) pauses the ad; coming back resumes it.
  useEffect(() => {
    if (!ad) return;
    const onVis = () => {
      const el = adRef.current;
      if (!el) return;
      if (document.visibilityState === "hidden") el.pause();
      else if (adOpenRef.current) el.play().catch(() => setPaused(true));
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [ad]);

  if (!ad) return null;

  const total = dur || ad.duration || 0;
  const skipAt = ad.skipOffset ?? (total > HARD_SKIP_S ? HARD_SKIP_S : null);
  const canSkip = started && skipAt !== null && elapsed >= skipAt;
  const left = total > 0 ? total - elapsed : 0;

  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  const openAdvertiser = () => {
    if (!ad.clickThrough) return;
    ping(ad.clickTracking);
    try { window.open(ad.clickThrough, "_blank", "noopener"); } catch { /* ignore */ }
  };

  return (
    <div
      className="preroll-ad absolute inset-0 z-[90] bg-black select-none"
      onClick={stop} onDoubleClick={stop} onPointerDown={stop} onPointerUp={stop}
      onTouchStart={stop} onTouchEnd={stop} onTouchMove={stop} onMouseDown={stop}
      role="dialog" aria-label="Advertisement"
    >
      <video
        ref={adRef}
        src={ad.mediaUrl}
        className="absolute inset-0 w-full h-full object-contain bg-black"
        playsInline
        preload="auto"
        controls={false}
        disablePictureInPicture
        onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d) && d > 0) setDur(d); }}
        onPlaying={() => {
          setPaused(false);
          if (!started) {
            setStarted(true);
            notePrerollShown();
            ping(ad.impressions);
            fire("creativeView");
            fire("start");
          } else fire("resume");
        }}
        onPause={() => { if (adOpenRef.current) setPaused(true); }}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          setElapsed(t);
          const d = total || e.currentTarget.duration;
          if (d > 0) {
            if (t >= d * 0.25) fire("firstQuartile");
            if (t >= d * 0.5) fire("midpoint");
            if (t >= d * 0.75) fire("thirdQuartile");
          }
        }}
        onEnded={() => { fire("complete"); finish("complete"); }}
        onError={() => { ping(ad.errors, { ERRORCODE: 405 }); finish("error"); }}
      />

      {paused && (
        <button
          type="button"
          className="preroll-ad__resume"
          aria-label="Play ad"
          onClick={() => { adRef.current?.play().catch(() => {}); }}
        >
          <PlayerGlyph name="play" className="w-7 h-7" />
        </button>
      )}

      <div className="preroll-ad__top">
        {ad.clickThrough && (
          <button type="button" className="preroll-ad__visit" onClick={openAdvertiser}>
            Visit advertiser <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="preroll-ad__bottom">
        <div className="preroll-ad__info">
          <span className="preroll-ad__badge">Ad</span>
          <span>{total > 0 ? fmt(left) : started ? "…" : "Loading"}</span>
          <button
            type="button"
            className="preroll-ad__mute"
            aria-label={muted ? "Unmute ad" : "Mute ad"}
            onClick={() => {
              const el = adRef.current; if (!el) return;
              el.muted = !el.muted; setMuted(el.muted);
              fire(el.muted ? "mute" : "unmute");
              firedRef.current.delete(el.muted ? "unmute" : "mute");
            }}
          >
            <PlayerGlyph name={muted ? "mute" : "volume"} className="w-4 h-4" />
          </button>
        </div>
        {skipAt !== null && (
          canSkip ? (
            <button type="button" className="preroll-ad__skip is-ready" onClick={() => finish("skip")}>
              Skip ad <span aria-hidden="true">▸|</span>
            </button>
          ) : (
            <div className="preroll-ad__skip" aria-live="polite">
              {started ? `Skip in ${Math.max(1, Math.ceil(skipAt - elapsed))}` : "Ad"}
            </div>
          )
        )}
      </div>

      <div className="preroll-ad__bar" aria-hidden="true">
        <div style={{ width: total > 0 ? `${Math.min(100, (elapsed / total) * 100)}%` : "0%" }} />
      </div>
    </div>
  );
};

export default PrerollAd;
