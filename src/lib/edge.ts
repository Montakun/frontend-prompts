/**
 * Every call from this site to the backend carries EDGE_SECRET; once the backend has the same
 * value it answers nobody else, so its public address cannot be used to go around Vercel. Calls
 * made for one visitor also carry that visitor's address, which the backend's limits count.
 */
export const EDGE_SECRET_HEADER = "x-montakun-edge";
export const CLIENT_IP_HEADER = "x-montakun-client-ip";

/**
 * The visitor's address. Vercel overwrites x-forwarded-for, so a visitor cannot choose it. Cloudflare
 * only appends to that header, so behind its tunnel (TRUST_CF_CONNECTING_IP=1, deploy/vps in the
 * backend repo) the address is the one header Cloudflare always sets itself.
 */
export const visitorIp = (h: Headers): string | null => {
  if (process.env.TRUST_CF_CONNECTING_IP === "1") return h.get("cf-connecting-ip")?.trim() || null;
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || null;
};

/**
 * Headers for one call to the backend. Leave `ip` out for data that is cached and shared between
 * visitors: Next keeps one cache entry per set of headers.
 */
export function edgeHeaders(ip?: string | null): Record<string, string> {
  const secret = process.env.EDGE_SECRET?.trim();
  if (!secret) return {};
  return { [EDGE_SECRET_HEADER]: secret, ...(ip ? { [CLIENT_IP_HEADER]: ip } : {}) };
}

/**
 * A visitor's own request headers, ready to forward to `target`: anything they claim about the
 * edge is dropped, and Host names the backend (its host routes requests by it).
 */
export function forwardedHeaders(incoming: Headers, target: URL): Headers {
  const h = new Headers(incoming);
  h.set("host", target.host);
  h.delete(EDGE_SECRET_HEADER);
  h.delete(CLIENT_IP_HEADER);
  for (const [k, v] of Object.entries(edgeHeaders(visitorIp(incoming)))) h.set(k, v);
  return h;
}
