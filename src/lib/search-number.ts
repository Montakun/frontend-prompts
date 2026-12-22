/** The number in "#600" or "600", the way the search box reads it; null for words. */
export function numberIn(q: string): number | null {
  const m = /^#?\s*(\d{1,9})$/.exec(q.trim());
  return m ? Number(m[1]) : null;
}
