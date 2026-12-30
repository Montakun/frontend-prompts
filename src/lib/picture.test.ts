import { describe, expect, it } from "vitest";
import type { Media } from "@/server/api-types";
import { pictureAt } from "./picture";

const copies = (...widths: number[]) => widths.map((width) => ({ width, src: `${width}.webp` }));
const image: Media = { id: "1", kind: "image", src: "big.jpg", width: 3000, height: 2000 };

describe("pictureAt", () => {
  it("takes the smallest copy that is wide enough", () => {
    const m = { ...image, resized: copies(480, 960, 1600) };
    expect([200, 480, 481, 1000].map((w) => pictureAt(m, w))).toEqual([
      "480.webp",
      "480.webp",
      "960.webp",
      "1600.webp",
    ]);
  });
  it("never loads the original of a very large picture, but does when it is only a bit larger", () => {
    expect(pictureAt({ ...image, resized: copies(480, 960, 1600) }, 3840)).toBe("1600.webp");
    expect(pictureAt({ ...image, width: 1200, resized: copies(480, 960) }, 1200)).toBe("big.jpg");
  });
  it("falls back to the original, or to the poster of a video", () => {
    expect(pictureAt(image, 200)).toBe("big.jpg");
    const video: Media = { ...image, kind: "video", src: "a.mp4", poster: "p.jpg" };
    expect(pictureAt(video, 200)).toBe("p.jpg");
    expect(pictureAt({ ...video, resized: copies(480) }, 200)).toBe("480.webp");
    expect(pictureAt({ ...video, poster: undefined }, 200)).toBeUndefined();
  });
});
