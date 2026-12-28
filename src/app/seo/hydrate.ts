/** True when the current document was filled by the build-time pre-renderer. */
export function isHydratingPrerender(): boolean {
  if (typeof document === "undefined") return false;
  const root = document.getElementById("root");
  return Boolean(root && root.childNodes.length > 0);
}

/** Skip entrance motion so the first client render matches pre-rendered HTML. */
export function shouldSkipEnterMotion(reduced: boolean | null): boolean {
  return Boolean(reduced) || isHydratingPrerender();
}
