import { db, ref, runTransaction } from "@/lib/firebase";
import { firePopunderAd } from "@/lib/adsterraAds";

/** A click-triggered sponsor never blocks downloading or claims provider revenue. */
export function fireAdOnly(reason = "download", isPremium?: boolean | null) {
  if (isPremium !== false) return;
  void firePopunderAd().then(opened => {
    if (!opened) return;
    const day = new Date().toISOString().slice(0, 10);
    void runTransaction(ref(db, `analytics/ads/${day}/${reason}/opened`), v => (Number(v) || 0) + 1);
  }).catch(() => {});
}
