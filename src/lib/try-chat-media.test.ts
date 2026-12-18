import { describe, expect, it } from "vitest";
import { checkFile, frameTimes, TRY_CHAT_FILE_LIMITS } from "./try-chat-media";

describe("try-chat files", () => {
  it("accepts images and videos within the limits", () => {
    expect(checkFile({ type: "image/png", size: 1000 })).toBeNull();
    expect(checkFile({ type: "video/mp4", size: 10 * 1024 * 1024 })).toBeNull();
    expect(checkFile({ type: "image/webp", size: TRY_CHAT_FILE_LIMITS.imageBytes + 1 })).toBe(
      "imageSize",
    );
    expect(checkFile({ type: "video/quicktime", size: TRY_CHAT_FILE_LIMITS.videoBytes + 1 })).toBe(
      "videoSize",
    );
    expect(checkFile({ type: "image/gif", size: 10 })).toBe("type");
    expect(checkFile({ type: "application/pdf", size: 10 })).toBe("type");
  });

  it("spreads 6 frames over the clip, inside its ends", () => {
    const ts = frameTimes(12);
    expect(ts).toHaveLength(6);
    expect(ts[0]).toBe(1);
    expect(ts[5]).toBe(11);
    expect(frameTimes(Number.NaN)).toEqual([0]);
  });
});
