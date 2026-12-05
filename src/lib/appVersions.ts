/** Release labels and Android build codes are separate contracts. */
export function releaseVersion(value: unknown): string {
  const name = String(value ?? "").trim();
  if (!/^\d+(?:\.\d+)*$/.test(name)) throw new Error("Enter a version such as 1.7.3 or 1.4.");
  return name;
}

export function compareReleaseVersions(a: string, b: string): number {
  const left = releaseVersion(a).split(".");
  const right = releaseVersion(b).split(".");
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const x = (left[i] || "0").replace(/^0+(?=\d)/, "");
    const y = (right[i] || "0").replace(/^0+(?=\d)/, "");
    if (x.length !== y.length) return x.length > y.length ? 1 : -1;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

export function androidBuildCode(value: unknown): number {
  const text = String(value ?? "").trim();
  const code = Number(text);
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(code) || code <= 0 || code > 2100000000) {
    throw new Error("Enter the APK's whole-number Android build code (versionCode).");
  }
  return code;
}

export function currentReleaseName(value: Record<string, unknown> | null): string {
  if (typeof value?.currentVersionName === "string") return value.currentVersionName;
  // Only reuse a release name if it belongs to the baseline build; never show 17 as 1.7.
  return value?.currentVersionCode === value?.versionCode && typeof value?.versionName === "string" ? value.versionName : "";
}