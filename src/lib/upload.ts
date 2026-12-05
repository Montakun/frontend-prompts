import { api } from "./api";
import type { UploadPurpose, UploadTicket } from "@/server/api-types";

/**
 * Backend local storage answers on /api/uploads/local/…; send that through our own /api
 * rewrite so the browser never makes a cross-origin PUT. R2 presigned URLs stay as they are.
 */
export function sameOriginUploadUrl(url: string, origin: string): string {
  try {
    const u = new URL(url, origin);
    return u.pathname.startsWith("/api/uploads/local/") ? `${u.pathname}${u.search}` : u.toString();
  } catch {
    return url;
  }
}

/** Same rule for the public URL we show as a preview. */
export const samePublicUrl = (url: string, origin: string) => sameOriginUploadUrl(url, origin);

/** POST /uploads for a presigned URL, then PUT the bytes with progress (0..1). */
export async function uploadFile(
  file: File,
  purpose: UploadPurpose,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<UploadTicket> {
  const ticket = await api<UploadTicket>("/uploads", {
    body: { fileName: file.name, mime: file.type, size: file.size, purpose },
    signal,
  });
  const url = sameOriginUploadUrl(ticket.uploadUrl, window.location.origin);
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(ticket.method ?? "PUT", url);
    for (const [k, v] of Object.entries(ticket.headers ?? {})) {
      if (k.toLowerCase() !== "content-length") xhr.setRequestHeader(k, v);
    }
    if (!Object.keys(ticket.headers ?? {}).some((k) => k.toLowerCase() === "content-type"))
      xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Upload failed: ${xhr.status}`));
    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort());
    xhr.send(file);
  });
  onProgress?.(1);
  return { ...ticket, publicUrl: samePublicUrl(ticket.publicUrl, window.location.origin) };
}

/** Pixel size of an image or video file, and the video length, read in the browser. */
export function readMediaInfo(
  file: File,
): Promise<{ width: number; height: number; durationS?: number }> {
  const url = URL.createObjectURL(file);
  const done = <T>(v: T) => {
    URL.revokeObjectURL(url);
    return v;
  };
  if (file.type.startsWith("video/")) {
    return new Promise((resolve) => {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.onloadedmetadata = () =>
        resolve(done({ width: v.videoWidth, height: v.videoHeight, durationS: v.duration }));
      v.onerror = () => resolve(done({ width: 16, height: 9 }));
      v.src = url;
    });
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(done({ width: img.naturalWidth, height: img.naturalHeight }));
    img.onerror = () => resolve(done({ width: 4, height: 5 }));
    img.src = url;
  });
}
