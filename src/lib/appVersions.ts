/** Dotted release versions such as 1.7.3 or 1.4. */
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
