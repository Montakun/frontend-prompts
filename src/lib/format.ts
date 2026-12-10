/** Small formatters that do not depend on next-intl (numbers/dates go through Intl in the UI). */

/**
 * Public number of a prompt: "#482". Plain and short (PO, 05/12/2026: "Nº 000482" read as
 * jargon). Never locale-formatted, so "#1234" stays the same in EN and VI.
 */
export function promptNumber(serial: number): string {
  if (!Number.isInteger(serial) || serial < 0) throw new RangeError(`Invalid serial: ${serial}`);
  return `#${serial}`;
}

/** "4.2 MB" / "820 KB" in the given locale. */
export function formatBytes(bytes: number, locale = "en"): string {
  const nf = (n: number, d: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: d }).format(n);
  if (bytes >= 1024 * 1024) return `${nf(bytes / (1024 * 1024), 1)} MB`;
  if (bytes >= 1024) return `${nf(bytes / 1024, 0)} KB`;
  return `${nf(bytes, 0)} B`;
}

/** Video length m:ss. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Percentage 0..100 for progress bars, clamped. */
export const percent = (value: number, total: number) =>
  total > 0 ? Math.max(0, Math.min(100, Math.round((value / total) * 100))) : 0;

/** "+20" / "−40" with a real minus sign, locale-formatted. */
export function signedAmount(n: number, locale = "en"): string {
  const abs = new Intl.NumberFormat(locale).format(Math.abs(n));
  return n < 0 ? `−${abs}` : `+${abs}`;
}

/** Initials for an avatar placeholder: "Minh Thư" → "MT". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** Safe-ish external URL for profile links: only http(s). */
export function safeHttpUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Href for a file we serve or store: a same-origin path ("/api/uploads/local/…", never "//host")
 * or an http(s) URL. Anything else (javascript:, data:, blob:…) gives null.
 */
export function safeFileHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (raw.startsWith("/")) return /^\/(?![/\\])/.test(raw) ? raw : null;
  return safeHttpUrl(raw);
}
