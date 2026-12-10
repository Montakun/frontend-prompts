/** `?a=1&b=x` from an object, skipping undefined, null and empty strings. "" when nothing is set. */
export function queryString(q: object) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(q) as [string, unknown][])
    if (v != null && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Cards per feed page. Small enough that infinite scroll kicks in early on a wide screen. */
export const FEED_PAGE_SIZE = 12;
