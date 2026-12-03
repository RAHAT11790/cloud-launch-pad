import { liveSiteHost } from "@/lib/siteDomain";

/** Our own site addresses — only these links get tagged. */
const OWN_HOSTS = ["rsanime03.lovable.app", "rsanime03.online", "www.rsanime03.online"];

/**
 * Adds utm_source=telegram&utm_medium=social to links that point to our own site,
 * so visitors from Telegram posts show up as Telegram in the traffic report.
 * Other links (channels, bots, sponsors) and already-tagged links stay as they are.
 */
export function tagTelegramLink(url: string, extraHosts: string[] = []): string {
  const raw = String(url || "").trim();
  let u: URL;
  try { u = new URL(raw); } catch { return raw; }
  const hosts = new Set([...OWN_HOSTS, ...extraHosts].map((h) => h.toLowerCase()));
  if (!hosts.has(u.hostname.toLowerCase())) return raw;
  if (u.searchParams.has("utm_source")) return raw;
  u.searchParams.set("utm_source", "telegram");
  u.searchParams.set("utm_medium", "social");
  return u.toString();
}

export function tagTelegramLinkLive(url: string): string {
  let live = "";
  try { live = liveSiteHost(); } catch { /* ignore */ }
  return tagTelegramLink(url, live ? [live] : []);
}
