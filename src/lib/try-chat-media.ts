/**
 * Prepares files for a try-it chat message in the browser: images are shrunk to JPEG
 * (≤ 1024 px), a video becomes up to 6 JPEG frames (≤ 512 px) spread over the clip. Nothing is
 * uploaded to storage; the frames go inline with the message and are not kept by the server.
 * Limits mirror the backend (TRY_CHAT_LIMITS) plus the file sizes the person picks from.
 */
export const TRY_CHAT_FILE_LIMITS = {
  attachments: 3,
  imageBytes: 5 * 1024 * 1024,
  videoBytes: 20 * 1024 * 1024,
  videoSeconds: 15,
  videoFrames: 6,
  imageSide: 1024,
  frameSide: 512,
  imageTypes: ["image/jpeg", "image/png", "image/webp"],
  videoTypes: ["video/mp4", "video/webm", "video/quicktime"],
} as const;

export type FileProblem = "type" | "imageSize" | "videoSize" | "videoLength" | "unreadable";

export interface Frame {
  mime: "image/jpeg";
  base64: string;
}
export interface PreparedAttachment {
  kind: "image" | "video";
  name: string;
  frames: Frame[];
  /** Small data URL for the chip in the composer. */
  thumb: string;
}

/** Type and size check before decoding (the video length is checked after loading it). */
export function checkFile(file: { type: string; size: number }): FileProblem | null {
  const L = TRY_CHAT_FILE_LIMITS;
  if ((L.imageTypes as readonly string[]).includes(file.type))
    return file.size > L.imageBytes ? "imageSize" : null;
  if ((L.videoTypes as readonly string[]).includes(file.type))
    return file.size > L.videoBytes ? "videoSize" : null;
  return "type";
}

/** Evenly spread capture times inside the clip, never the very first or last instant. */
export function frameTimes(duration: number, count: number = TRY_CHAT_FILE_LIMITS.videoFrames) {
  if (!Number.isFinite(duration) || duration <= 0) return [0];
  const n = Math.max(1, count);
  return Array.from({ length: n }, (_, i) => Number((((i + 0.5) / n) * duration).toFixed(3)));
}

function draw(source: CanvasImageSource, w: number, h: number, side: number): Frame {
  const scale = Math.min(1, side / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/jpeg", 0.8);
  return { mime: "image/jpeg", base64: url.slice(url.indexOf(",") + 1) };
}

const dataUrl = (f: Frame) => `data:${f.mime};base64,${f.base64}`;

async function prepareImage(file: File): Promise<PreparedAttachment> {
  const bitmap = await createImageBitmap(file);
  try {
    const frame = draw(bitmap, bitmap.width, bitmap.height, TRY_CHAT_FILE_LIMITS.imageSide);
    return { kind: "image", name: file.name, frames: [frame], thumb: dataUrl(frame) };
  } finally {
    bitmap.close();
  }
}

function once(target: EventTarget, ok: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = () => {
      target.removeEventListener(ok, done);
      target.removeEventListener("error", fail);
      resolve();
    };
    const fail = () => {
      target.removeEventListener(ok, done);
      target.removeEventListener("error", fail);
      reject(new Error("unreadable"));
    };
    target.addEventListener(ok, done);
    target.addEventListener("error", fail);
  });
}

async function prepareVideo(file: File): Promise<PreparedAttachment | "videoLength"> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  try {
    video.src = url;
    await once(video, "loadeddata");
    if (video.duration > TRY_CHAT_FILE_LIMITS.videoSeconds + 0.5) return "videoLength";
    const frames: Frame[] = [];
    for (const t of frameTimes(video.duration)) {
      video.currentTime = t;
      await once(video, "seeked");
      frames.push(draw(video, video.videoWidth, video.videoHeight, TRY_CHAT_FILE_LIMITS.frameSide));
    }
    return { kind: "video", name: file.name, frames, thumb: dataUrl(frames[0]!) };
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

export async function prepareFile(file: File): Promise<PreparedAttachment | FileProblem> {
  const problem = checkFile(file);
  if (problem) return problem;
  try {
    return file.type.startsWith("video/") ? await prepareVideo(file) : await prepareImage(file);
  } catch {
    return "unreadable";
  }
}
