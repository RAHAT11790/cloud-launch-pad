import type { ReactNode } from "react";

/**
 * Website and APK mode both run the full website. In APK mode only some
 * episodes and all movies are app-only (see `appOnlyLock.ts`); the `/app`
 * download page is a normal route.
 */
export default function AppModeGate({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
