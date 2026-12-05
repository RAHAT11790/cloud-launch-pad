import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { APP_PAGE_PATH, appModeRedirects, isInstalledAppClient, useAppMode } from "@/lib/appMode";

const ApkLandingPage = lazy(() => import("@/pages/ApkLandingPage"));

const Loader = () => (
  <div className="fixed inset-0 z-[300] flex items-center justify-center bg-background">
    <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
  </div>
);

/**
 * APK mode: every user-panel path shows the app download page instead of the website.
 * The website's own tree is not mounted at all while redirected.
 */
export default function AppModeGate({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { cfg, ready } = useAppMode();
  const isAdmin = /^\/admin(?:\/|$)/.test(pathname);
  const redirect = appModeRedirects(pathname, cfg.mode, navigator.userAgent);

  useEffect(() => {
    if (redirect) navigate(APP_PAGE_PATH, { replace: true });
  }, [redirect, navigate]);

  if (!isAdmin && !ready) return <Loader />;
  // In APK mode the download page renders alone (also on /app), so no site-wide watcher can bounce it.
  const showLanding = cfg.mode === "apk" && !isAdmin && !isInstalledAppClient(navigator.userAgent);
  if (showLanding) return <Suspense fallback={<Loader />}><ApkLandingPage /></Suspense>;
  return <>{children}</>;
}
