/** Fired just before a programmatic navigation (router.push / replace); NavProgress shows its bar. */
export const NAV_START = "montakun:nav-start";

export function signalNavStart() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(NAV_START));
}
