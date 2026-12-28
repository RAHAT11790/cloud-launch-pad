// /ads route (Android app WebView): which Adsterra format one visit shows.
export type AppAdFormat = "popunder" | "smartlink" | "none";

/** Share of visits that get the Popunder when both formats are configured. */
export const POPUNDER_SHARE = 0.7;

/** `roll` is a 0..1 random number. A missing format always falls back to the other one. */
export function pickAppAdFormat(roll: number, hasPopunder: boolean, hasSmartlink: boolean): AppAdFormat {
  if (!hasPopunder && !hasSmartlink) return "none";
  if (!hasPopunder) return "smartlink";
  if (!hasSmartlink) return "popunder";
  return roll < POPUNDER_SHARE ? "popunder" : "smartlink";
}
