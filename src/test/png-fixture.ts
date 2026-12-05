import { deflateSync } from "node:zlib";

/** Builds tiny valid PNGs with text chunks, for metadata tests (unit and E2E fixtures). */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "latin1");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "latin1"), data])), 0);
  return Buffer.concat([head, data, crc]);
}

export type TextChunk =
  | { type: "tEXt"; key: string; text: string }
  | { type: "iTXt"; key: string; text: string; compressed?: boolean }
  | { type: "zTXt"; key: string; text: string };

/** A width×height RGB PNG, solid colour, with the given text chunks before IDAT. */
export function makePng(
  texts: TextChunk[] = [],
  width = 4,
  height = 5,
  rgb = [201, 58, 20],
): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  const rows: number[] = [];
  for (let y = 0; y < height; y++) {
    rows.push(0);
    for (let x = 0; x < width; x++) rows.push(...rgb);
  }
  const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr)];
  for (const t of texts) {
    const key = Buffer.from(t.key, "latin1");
    if (t.type === "tEXt") {
      parts.push(
        chunk("tEXt", Buffer.concat([key, Buffer.from([0]), Buffer.from(t.text, "latin1")])),
      );
    } else if (t.type === "zTXt") {
      parts.push(
        chunk(
          "zTXt",
          Buffer.concat([key, Buffer.from([0, 0]), deflateSync(Buffer.from(t.text, "latin1"))]),
        ),
      );
    } else {
      const body = t.compressed
        ? deflateSync(Buffer.from(t.text, "utf8"))
        : Buffer.from(t.text, "utf8");
      parts.push(
        chunk("iTXt", Buffer.concat([key, Buffer.from([0, t.compressed ? 1 : 0, 0, 0, 0]), body])),
      );
    }
  }
  parts.push(chunk("IDAT", deflateSync(Buffer.from(rows))), chunk("IEND", new Uint8Array()));
  return Buffer.concat(parts);
}

export const toArrayBuffer = (b: Buffer) =>
  b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
