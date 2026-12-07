import { toast } from "sonner";

import { isInTelegramWebView, openExternalBrowser } from "@/lib/openExternal";

const isHttpUrl = (value: string) => /^https?:\/\//i.test(value);

/**
 * APK files are served from the owner's own permanent direct link (Cloudflare R2),
 * so the link is opened as-is — never through the video servers.
 */
export function triggerApkDownload(rawUrl: string, fileName?: string): boolean {
  const url = String(rawUrl || "").trim();
  if (!url || !isHttpUrl(url)) {
    toast.error("Download link is invalid");
    return false;
  }
  if (isInTelegramWebView()) {
    openExternalBrowser(url);
    return true;
  }
  const link = document.createElement("a");
  link.href = url;
  link.rel = "noopener noreferrer";
  link.download = fileName || "app.apk";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
